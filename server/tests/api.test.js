process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-123456';
process.env.GROQ_API_KEY = 'test-groq-key';
process.env.CLIENT_URL = 'http://localhost:5173';

const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const { MongoMemoryServer } = require('mongodb-memory-server-core');

// Email and Groq are replaced so tests never touch the network
process.env.BREVO_API_KEY = 'test-brevo-key';
const sent = [];
let emailShouldFail = false;
let groqReply;

mock.method(axios, 'post', async (url, body) => {
    if (url.includes('brevo')) {
        if (emailShouldFail) throw new Error('mail down');
        sent.push({ to: body.to[0].email, otp: body.textContent.match(/\d{6}/)[0] });
        return { data: {} };
    }
    if (groqReply instanceof Error) throw groqReply;
    return { data: { choices: [{ message: { content: groqReply } }] } };
});

const createApp = require('../app');
const User = require('../models/User');
const EmailHistory = require('../models/EmailHistory');

const GOOD_REPLY = JSON.stringify({
    subject: 'Subject',
    emailBody: 'Body',
    linkedInDM: 'DM',
    followUpEmail: 'Follow up',
});

let mongo;
let app;

before(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    await User.init();
});

after(async () => {
    await mongoose.disconnect();
    await mongo.stop();
});

beforeEach(async () => {
    await User.deleteMany({});
    await EmailHistory.deleteMany({});
    sent.length = 0;
    emailShouldFail = false;
    groqReply = GOOD_REPLY;
    app = createApp(); // fresh rate limit counters
});

const account = { username: 'Test User', email: 'test@example.com', password: 'password123' };

// Registers and verifies an account, returning a logged-in cookie-keeping client
async function signedInAgent(overrides = {}) {
    const details = { ...account, ...overrides };
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(details).expect(201);
    await agent
        .post('/api/auth/verify-otp')
        .send({ email: details.email, otp: sent.at(-1).otp })
        .expect(200);
    return agent;
}

test('health check reports the database status', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.deepEqual(res.body, { status: 'ok', database: 'connected' });
});

test('registration hashes the password and leaks nothing', async () => {
    const res = await request(app).post('/api/auth/register').send(account).expect(201);
    assert.deepEqual(Object.keys(res.body).sort(), ['email', 'message']);

    const user = await User.findOne({ email: account.email }).select('+password +otp');
    assert.notEqual(user.password, account.password);
    assert.match(user.password, /^\$2[aby]\$12\$/);
    assert.notEqual(user.otp, sent[0].otp);
});

test('duplicate email is rejected regardless of letter case', async () => {
    await request(app).post('/api/auth/register').send(account).expect(201);
    const res = await request(app)
        .post('/api/auth/register')
        .send({ ...account, email: 'TEST@Example.com' })
        .expect(409);
    assert.equal(res.body.message, 'Email already in use');
});

test('invalid input is rejected', async () => {
    for (const body of [{}, { ...account, email: 'nope' }, { ...account, password: 'short' }]) {
        await request(app).post('/api/auth/register').send(body).expect(400);
    }
    // MongoDB operator injection
    await request(app)
        .post('/api/auth/login')
        .send({ email: { $ne: null }, password: 'password123' })
        .expect(400);
    await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{bad')
        .expect(400);
});

test('a failed verification email leaves no account behind', async () => {
    emailShouldFail = true;
    await request(app).post('/api/auth/register').send(account).expect(503);
    assert.equal(await User.countDocuments(), 0);
});

test('verification sets an HTTP-only cookie and no token in the body', async () => {
    await request(app).post('/api/auth/register').send(account).expect(201);
    const res = await request(app)
        .post('/api/auth/verify-otp')
        .send({ email: account.email, otp: sent[0].otp })
        .expect(200);

    assert.match(res.headers['set-cookie'][0], /nextmail_token=.*HttpOnly.*SameSite=Lax/);
    assert.equal(res.body.token, undefined);
    assert.equal(res.body.user.password, undefined);
});

test('the code is locked after five wrong guesses', async () => {
    await request(app).post('/api/auth/register').send(account).expect(201);
    const wrong = sent[0].otp === '111111' ? '222222' : '111111';
    for (let i = 0; i < 5; i += 1) {
        await request(app)
            .post('/api/auth/verify-otp')
            .send({ email: account.email, otp: wrong })
            .expect(400);
    }
    await request(app)
        .post('/api/auth/verify-otp')
        .send({ email: account.email, otp: sent[0].otp })
        .expect(400);
});

test('an expired code is rejected, and resend respects the cooldown', async () => {
    await request(app).post('/api/auth/register').send(account).expect(201);
    await User.updateOne({}, { otpExpiry: new Date(Date.now() - 1000) });
    await request(app)
        .post('/api/auth/verify-otp')
        .send({ email: account.email, otp: sent[0].otp })
        .expect(400);

    await request(app).post('/api/auth/resend-otp').send({ email: account.email }).expect(200);
    assert.equal(sent.length, 1); // still cooling down

    await User.updateOne({}, { otpSentAt: new Date(Date.now() - 61000) });
    await request(app).post('/api/auth/resend-otp').send({ email: account.email }).expect(200);
    assert.equal(sent.length, 2);
    await request(app)
        .post('/api/auth/verify-otp')
        .send({ email: account.email, otp: sent[1].otp })
        .expect(200);
});

test('login accepts the right password and rejects wrong ones', async () => {
    await signedInAgent();

    const ok = await request(app).post('/api/auth/login').send(account).expect(200);
    assert.ok(ok.headers['set-cookie']);

    const wrong = await request(app)
        .post('/api/auth/login')
        .send({ email: account.email, password: 'wrong-password' })
        .expect(401);
    const unknown = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'wrong-password' })
        .expect(401);
    assert.equal(wrong.body.message, unknown.body.message);
});

test('an unverified account cannot log in', async () => {
    await request(app).post('/api/auth/register').send(account).expect(201);
    const res = await request(app).post('/api/auth/login').send(account).expect(403);
    assert.equal(res.body.code, 'EMAIL_NOT_VERIFIED');
    assert.equal(res.headers['set-cookie'], undefined);
});

test('an account created by the previous version can still log in', async () => {
    const bcrypt = require('bcrypt');
    await User.collection.insertOne({
        username: 'Old User',
        email: 'old@example.com',
        password: await bcrypt.hash('123456', 10),
        isVerified: true,
    });
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: 'old@example.com', password: '123456' }).expect(200);
    await agent.get('/api/auth/me').expect(200);
});

test('repeated wrong passwords are rate limited', async () => {
    const attempt = () =>
        request(app).post('/api/auth/login').send({ email: account.email, password: 'bad-password' });
    for (let i = 0; i < 10; i += 1) await attempt().expect(401);
    await attempt().expect(429);
});

test('protected routes require a valid, unexpired token', async () => {
    await request(app).get('/api/auth/me').expect(401);
    await request(app).get('/api/ai/history').expect(401);
    await request(app).post('/api/ai/generate-email').send({ prompt: 'SDE role' }).expect(401);

    await signedInAgent();
    const { _id } = await User.findOne();
    const forged = jwt.sign({ id: String(_id), v: 0 }, 'some-other-secret');
    const expired = jwt.sign({ id: String(_id), v: 0, exp: 1 }, process.env.JWT_SECRET);
    for (const token of [forged, expired, 'garbage']) {
        await request(app).get('/api/auth/me').set('Cookie', `nextmail_token=${token}`).expect(401);
    }
});

test('logout ends the session, even for a copied cookie', async () => {
    const agent = await signedInAgent();
    const login = await request(app).post('/api/auth/login').send(account).expect(200);
    const copied = login.headers['set-cookie'][0].split(';')[0];

    await agent.get('/api/auth/me').expect(200);
    await agent.post('/api/auth/logout').expect(200);
    await agent.get('/api/auth/me').expect(401);
    await request(app).get('/api/auth/me').set('Cookie', copied).expect(401);

    // and logging in again works
    await agent.post('/api/auth/login').send(account).expect(200);
    await agent.get('/api/auth/me').expect(200);
});

test('email generation saves history and each user sees only their own', async () => {
    const alice = await signedInAgent({ email: 'alice@example.com' });
    const bob = await signedInAgent({ email: 'bob@example.com' });
    const bobUser = await User.findOne({ email: 'bob@example.com' });

    const res = await alice
        .post('/api/ai/generate-email')
        .send({ prompt: '  SDE role  ', user: String(bobUser._id) })
        .expect(200);
    assert.equal(res.body.data.subject, 'Subject');

    const mine = await alice.get('/api/ai/history').expect(200);
    assert.equal(mine.body.data.length, 1);
    assert.equal(mine.body.data[0].prompt, 'SDE role');

    const theirs = await bob.get(`/api/ai/history?user=${mine.body.data[0].user}`).expect(200);
    assert.equal(theirs.body.data.length, 0);
});

test('a visitor cannot read saved history or spend the Groq quota', async () => {
    const owner = await signedInAgent();
    await owner.post('/api/ai/generate-email').send({ prompt: 'private prompt' }).expect(200);

    const history = await request(app).get('/api/ai/history').expect(401);
    assert.doesNotMatch(JSON.stringify(history.body), /private prompt/);
    await request(app).post('/api/ai/generate-email').send({ prompt: 'free ride' }).expect(401);
    assert.equal(await EmailHistory.countDocuments(), 1);
});

test('AI failures return safe messages and save nothing', async () => {
    const agent = await signedInAgent();
    const generate = () => agent.post('/api/ai/generate-email').send({ prompt: 'SDE role' });

    groqReply = 'not json';
    await generate().expect(502);
    groqReply = JSON.stringify({ subject: 'Only a subject', emailBody: 'x' });
    await generate().expect(502);

    groqReply = Object.assign(new Error('secret detail'), {
        response: { status: 401, data: { error: { message: 'secret detail' } } },
    });
    const res = await generate().expect(502);
    assert.doesNotMatch(JSON.stringify(res.body), /secret/);

    groqReply = Object.assign(new Error('slow down'), { response: { status: 429 } });
    await generate().expect(429);

    await agent.post('/api/ai/generate-email').send({ prompt: 'x'.repeat(2001) }).expect(400);
    assert.equal(await EmailHistory.countDocuments(), 0);
});

test('CORS and origin checks only allow the frontend', async () => {
    const allowed = await request(app)
        .options('/api/auth/login')
        .set('Origin', 'http://localhost:5173')
        .set('Access-Control-Request-Method', 'POST')
        .expect(204);
    assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(allowed.headers['access-control-allow-credentials'], 'true');

    const blocked = await request(app)
        .post('/api/auth/logout')
        .set('Origin', 'https://evil.example')
        .expect(403);
    assert.equal(blocked.headers['access-control-allow-origin'], undefined);
    assert.ok(blocked.headers['x-content-type-options']);
});
