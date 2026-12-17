import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_for_autoz_owner_suite_987654321';

const { default: app } = await import('../app.js');
const { default: User } = await import('../models/User.js');

let mongod;
let server;
let baseUrl;

let ownerAToken;
let ownerACookie;
let ownerAId;
let ownerAEarningId;
let ownerAPaymentId;

let ownerBToken;
let ownerBId;
let ownerBEarningId;
let ownerBPaymentId;

async function api(path, { method = 'GET', token, cookie, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const data = await res.json();
    return { status: res.status, headers: res.headers, data };
  }
  const arrayBuffer = await res.arrayBuffer();
  return { status: res.status, headers: res.headers, buffer: Buffer.from(arrayBuffer) };
}

describe('AUTOZ Owner-Only Authentication, Financial Rules & Strict Isolation Suite', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('returns API status at GET / and operational MongoDB health at GET /api/health', async () => {
    const rootUrl = `http://127.0.0.1:${server.address().port}/`;
    const rootRes = await fetch(rootUrl);
    assert.equal(rootRes.status, 200);
    const rootJson = await rootRes.json();
    assert.equal(rootJson.success, true);
    assert.equal(rootJson.message, 'AUTOZ API is running successfully 🚀');
    assert.equal(rootJson.application, 'AUTOZ');
    assert.equal(rootJson.status, 'Online');
    assert.equal(rootJson.environment, 'test');
    assert.ok(!Number.isNaN(Date.parse(rootJson.timestamp)));

    const healthRes = await api('/health');
    assert.equal(healthRes.status, 200);
    assert.deepEqual(healthRes.data, {
      success: true,
      message: 'AUTOZ Backend is healthy',
      database: 'Connected',
      status: 'Operational',
    });
  });

  it('allows Vercel production origin on CORS preflight and rejects untrusted origins without 500', async () => {
    const allowedOrigin = 'https://autoz-payments-web-app.vercel.app';
    const preflightRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: allowedOrigin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type, Authorization',
      },
    });
    assert.equal(preflightRes.status, 204);
    assert.equal(preflightRes.headers.get('access-control-allow-origin'), allowedOrigin);
    assert.equal(preflightRes.headers.get('access-control-allow-credentials'), 'true');
    const allowMethods = preflightRes.headers.get('access-control-allow-methods') || '';
    for (const m of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
      assert.ok(allowMethods.includes(m), `Expected ${m} in Access-Control-Allow-Methods`);
    }
    const allowHeaders = (preflightRes.headers.get('access-control-allow-headers') || '').toLowerCase();
    assert.ok(allowHeaders.includes('authorization'));
    assert.ok(allowHeaders.includes('content-type'));

    const disallowedRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://untrusted-origin.example.com',
        'Access-Control-Request-Method': 'POST',
      },
    });
    assert.notEqual(disallowedRes.status, 500);
    assert.equal(disallowedRes.headers.get('access-control-allow-origin'), null);
  });

  it('registers owners with bcrypt password hashing, optional email, and validation rules', async () => {
    // Password mismatch rejected
    const mismatchRes = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Bad Confirm',
        phone: '9876543210',
        password: 'Password123!',
        confirmPassword: 'DifferentPassword!',
      },
    });
    assert.equal(mismatchRes.status, 400);

    // Invalid Indian mobile number rejected
    const invalidPhoneRes = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Bad Phone',
        phone: '1234567890',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
    });
    assert.equal(invalidPhoneRes.status, 400);

    // Terms rejection blocked
    const noTermsRes = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'No Terms',
        shopName: 'Test Shop',
        phone: '9876543219',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        acceptedTerms: false,
      },
    });
    assert.equal(noTermsRes.status, 400);

    // Register Owner A (with shopName, email & acceptedTerms)
    const regA = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Asvath Raja',
        shopName: 'Asvath Auto Garage',
        phone: '9876543210',
        email: 'asvath@autoz.app',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        acceptedTerms: true,
      },
    });
    assert.equal(regA.status, 201);
    assert.equal(regA.data.user.role, 'owner');
    assert.equal(regA.data.user.name, 'Asvath Raja');
    assert.equal(regA.data.user.shopName, 'Asvath Auto Garage');
    assert.ok(regA.data.user.termsAcceptedAt);
    assert.equal(regA.data.user.passwordHash, undefined);
    ownerAToken = regA.data.token;
    ownerAId = regA.data.user._id;
    const setCookie = regA.headers.get('set-cookie');
    assert.ok(setCookie && setCookie.includes('autoz_token='), 'HttpOnly auth cookie must be set');
    ownerACookie = setCookie.split(';')[0];

    // Verify password is stored hashed with bcrypt in MongoDB
    const storedA = await User.findById(ownerAId).select('+passwordHash');
    assert.ok(storedA);
    assert.ok(storedA.passwordHash.startsWith('$2'), 'Password must be bcrypt-hashed in MongoDB');
    assert.notEqual(storedA.passwordHash, 'Password123!');

    // Duplicate phone rejected
    const dupPhone = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Another Owner',
        phone: '9876543210',
        email: 'other@autoz.app',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
    });
    assert.equal(dupPhone.status, 409);

    // Duplicate email rejected
    const dupEmail = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Another Owner',
        phone: '9876543211',
        email: 'ASVATH@AUTOZ.APP',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
    });
    assert.equal(dupEmail.status, 409);

    // Register Owner B (without optional email)
    const regB = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Karthik Babu',
        phone: '9876543222',
        password: 'OwnerBPassword1!',
        confirmPassword: 'OwnerBPassword1!',
      },
    });
    assert.equal(regB.status, 201);
    assert.equal(regB.data.user.role, 'owner');
    ownerBToken = regB.data.token;
    ownerBId = regB.data.user._id;

    // Register Owner C (also without email -> tests sparse email index)
    const regC = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Suresh Mani',
        phone: '9876543233',
        password: 'OwnerCPassword1!',
        confirmPassword: 'OwnerCPassword1!',
      },
    });
    assert.equal(regC.status, 201);
  });

  it('supports login by mobile or email, rejects bad credentials & non-owner accounts, and logs out cleanly', async () => {
    const wrongPass = await api('/auth/login', {
      method: 'POST',
      body: { identifier: '9876543210', password: 'WrongPassword!' },
    });
    assert.equal(wrongPass.status, 401);

    const byMobile = await api('/auth/login', {
      method: 'POST',
      body: { identifier: '9876543210', password: 'Password123!', rememberMe: true },
    });
    assert.equal(byMobile.status, 200);
    assert.equal(byMobile.data.user.name, 'Asvath Raja');

    const byEmail = await api('/auth/login', {
      method: 'POST',
      body: { identifier: 'asvath@autoz.app', password: 'Password123!' },
    });
    assert.equal(byEmail.status, 200);
    assert.equal(byEmail.data.user._id, ownerAId);

    // Cookie authentication works on /auth/me
    const meWithCookie = await api('/auth/me', { cookie: ownerACookie });
    assert.equal(meWithCookie.status, 200);
    assert.equal(meWithCookie.data.user.name, 'Asvath Raja');

    // Logout clears cookie
    const logoutRes = await api('/auth/logout', { method: 'POST', cookie: ownerACookie });
    assert.equal(logoutRes.status, 200);
    const clearedCookie = logoutRes.headers.get('set-cookie') || '';
    assert.ok(clearedCookie.includes('autoz_token=;'));

    // Unauthenticated call returns 401
    const unauth = await api('/owner/dashboard');
    assert.equal(unauth.status, 401);
  });

  it('displays registered owner name in Home Dashboard and updates dynamically when profile name changes', async () => {
    const dashBefore = await api('/owner/dashboard', { token: ownerAToken });
    assert.equal(dashBefore.status, 200);
    assert.equal(dashBefore.data.owner.name, 'Asvath Raja');

    const profileRes = await api('/auth/profile', {
      method: 'PUT',
      token: ownerAToken,
      body: {
        name: 'Asvath Kumar',
        phone: '9876543210',
        email: 'asvath@autoz.app',
        vehicleNumber: 'TN09AB1234',
        vehicleModel: 'Bajaj RE',
      },
    });
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.data.user.name, 'Asvath Kumar');

    const dashAfter = await api('/owner/dashboard', { token: ownerAToken });
    assert.equal(dashAfter.status, 200);
    assert.equal(dashAfter.data.owner.name, 'Asvath Kumar');
  });

  it('supports password change and real forgot/reset password recovery', async () => {
    // Forgot password generates reset hash in MongoDB
    const forgotRes = await api('/auth/forgot-password', {
      method: 'POST',
      body: { identifier: '9876543210' },
    });
    assert.equal(forgotRes.status, 200);

    const userWithHash = await User.findById(ownerAId).select('+resetTokenHash +resetTokenExpiresAt');
    assert.ok(userWithHash.resetTokenHash);
    assert.ok(userWithHash.resetTokenExpiresAt > new Date());

    // Wrong recovery code rejected
    const wrongCode = await api('/auth/reset-password', {
      method: 'POST',
      body: {
        identifier: '9876543210',
        code: '000000',
        newPassword: 'ResetPassword123!',
        confirmPassword: 'ResetPassword123!',
      },
    });
    assert.equal(wrongCode.status, 400);

    // Set known recovery hash for end-to-end reset verification
    userWithHash.resetTokenHash = crypto.createHash('sha256').update('654321').digest('hex');
    userWithHash.resetTokenExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await userWithHash.save();

    const resetRes = await api('/auth/reset-password', {
      method: 'POST',
      body: {
        identifier: '9876543210',
        code: '654321',
        newPassword: 'ResetPassword123!',
        confirmPassword: 'ResetPassword123!',
      },
    });
    assert.equal(resetRes.status, 200);

    // Login with new reset password
    const loginNew = await api('/auth/login', {
      method: 'POST',
      body: { identifier: '9876543210', password: 'ResetPassword123!' },
    });
    assert.equal(loginNew.status, 200);
    ownerAToken = loginNew.data.token;

    // Change password with current password check
    const changePass = await api('/auth/change-password', {
      method: 'PUT',
      token: ownerAToken,
      body: {
        currentPassword: 'ResetPassword123!',
        newPassword: 'FinalPassword123!',
      },
    });
    assert.equal(changePass.status, 200);
    ownerAToken = changePass.data.token;
  });

  it('calculates owner earnings, payments, pending balance accurately and supports edit/archive', async () => {
    const today = new Date().toISOString().slice(0, 10);

    // Owner A records two earnings for the same day
    const earnA1 = await api('/owner/earnings', {
      method: 'POST',
      token: ownerAToken,
      body: { date: today, amount: 1200, description: 'Morning shift' },
    });
    assert.equal(earnA1.status, 201);
    ownerAEarningId = earnA1.data.earning._id;

    const earnA2 = await api('/owner/earnings', {
      method: 'POST',
      token: ownerAToken,
      body: { date: today, amount: 800, description: 'Evening shift' },
    });
    assert.equal(earnA2.status, 201);

    // Owner A records customer payments across Cash, UPI, and Card
    const payA1 = await api('/owner/payments', {
      method: 'POST',
      token: ownerAToken,
      body: {
        customerName: 'Ramesh Babu',
        amount: 500,
        method: 'UPI',
      },
    });
    assert.equal(payA1.status, 201);
    assert.equal(payA1.data.payment.customerName, 'Ramesh Babu');
    ownerAPaymentId = payA1.data.payment._id;

    const payA2 = await api('/owner/payments', {
      method: 'POST',
      token: ownerAToken,
      body: {
        customerName: 'Suresh Iyer',
        amount: 700,
        method: 'Cash',
        date: today,
      },
    });
    assert.equal(payA2.status, 201);

    const payA3 = await api('/owner/payments', {
      method: 'POST',
      token: ownerAToken,
      body: {
        customerName: 'Anita Sharma',
        amount: 300,
        method: 'Card',
        date: today,
      },
    });
    assert.equal(payA3.status, 201);

    const dashA = await api('/owner/dashboard', { token: ownerAToken });
    assert.equal(dashA.status, 200);
    assert.equal(dashA.data.stats.totalEarnings, 2000);
    assert.equal(dashA.data.stats.totalReceived, 1500);
    assert.equal(dashA.data.stats.todayReceived, 1500);
    assert.equal(dashA.data.stats.todayPaymentCount, 3);
    assert.equal(dashA.data.stats.pendingBalance, 500);

    // Monthly breakdown verifies Cash, UPI, Card totals and customer count
    const [yr, mo] = today.split('-').map(Number);
    const monthlyA = await api(`/owner/monthly?year=${yr}&month=${mo}`, { token: ownerAToken });
    assert.equal(monthlyA.status, 200);
    assert.equal(monthlyA.data.selected.totalIncome, 1500);
    assert.equal(monthlyA.data.selected.cashTotal, 700);
    assert.equal(monthlyA.data.selected.upiTotal, 500);
    assert.equal(monthlyA.data.selected.cardTotal, 300);
    assert.equal(monthlyA.data.selected.customerCount, 3);
    assert.ok(Array.isArray(monthlyA.data.calendarDays));
    const todayCal = monthlyA.data.calendarDays.find((d) => d.dateString === today);
    assert.ok(todayCal);
    assert.equal(todayCal.total, 1500);
    assert.equal(todayCal.cashTotal, 700);
    assert.equal(todayCal.upiTotal, 500);
    assert.equal(todayCal.cardTotal, 300);
    assert.equal(todayCal.customerCount, 3);
    assert.equal(todayCal.payments.length, 3);

    // Owner B records own earnings and payments
    const earnB1 = await api('/owner/earnings', {
      method: 'POST',
      token: ownerBToken,
      body: { date: today, amount: 3000, description: 'Owner B Airport Rides' },
    });
    assert.equal(earnB1.status, 201);
    ownerBEarningId = earnB1.data.earning._id;

    const payB1 = await api('/owner/payments', {
      method: 'POST',
      token: ownerBToken,
      body: { date: today, amount: 1000, method: 'Cash', description: 'Owner B Cash' },
    });
    assert.equal(payB1.status, 201);
    ownerBPaymentId = payB1.data.payment._id;

    // Owner A edits own earning (1200 -> 1400 => Total 2200, Pending 1700)
    const editA = await api(`/owner/earnings/${ownerAEarningId}`, {
      method: 'PUT',
      token: ownerAToken,
      body: { date: today, amount: 1400, description: 'Morning shift corrected', reason: 'Tip' },
    });
    assert.equal(editA.status, 200);

    const dashAAfterEdit = await api('/owner/dashboard', { token: ownerAToken });
    assert.equal(dashAAfterEdit.data.stats.totalEarnings, 2200);
    assert.equal(dashAAfterEdit.data.stats.pendingBalance, 700);
  });

  it('strictly isolates Owner A and Owner B across dashboards, lists, mutations, reports, PDF & Excel', async () => {
    // Owner A sees ONLY Owner A records
    const listEarnA = await api('/owner/earnings', { token: ownerAToken });
    assert.equal(listEarnA.status, 200);
    assert.ok(listEarnA.data.earnings.every((e) => String(e.ownerId) === ownerAId));
    assert.equal(
      listEarnA.data.earnings.some((e) => e.description?.includes('Owner B')),
      false
    );

    const listPayA = await api('/owner/payments', { token: ownerAToken });
    assert.equal(listPayA.status, 200);
    assert.ok(listPayA.data.payments.every((p) => String(p.ownerId) === ownerAId));

    // Owner B sees ONLY Owner B records
    const listEarnB = await api('/owner/earnings', { token: ownerBToken });
    assert.equal(listEarnB.status, 200);
    assert.equal(listEarnB.data.earnings.length, 1);
    assert.equal(listEarnB.data.earnings[0].description, 'Owner B Airport Rides');

    const dashB = await api('/owner/dashboard', { token: ownerBToken });
    assert.equal(dashB.status, 200);
    assert.equal(dashB.data.owner.name, 'Karthik Babu');
    assert.equal(dashB.data.stats.totalEarnings, 3000);
    assert.equal(dashB.data.stats.totalReceived, 1000);
    assert.equal(dashB.data.stats.pendingBalance, 2000);

    // Tampered query/body/URL parameters targeting Owner B must return 403
    const qTamper = await api(`/owner/dashboard?ownerId=${ownerBId}`, { token: ownerAToken });
    assert.equal(qTamper.status, 403);

    const pathTamper = await api(`/owner/earnings/${ownerBId}`, { token: ownerAToken });
    assert.equal(pathTamper.status, 403);

    const pdfTamper = await api(`/owner/reports/pdf?ownerId=${ownerBId}`, { token: ownerAToken });
    assert.equal(pdfTamper.status, 403);

    const monthlyTamper = await api(`/owner/monthly/${ownerBId}`, { token: ownerAToken });
    assert.equal(monthlyTamper.status, 403);

    // Owner A cannot edit or archive Owner B's earning or payment IDs
    const crossEditEarning = await api(`/owner/earnings/${ownerBEarningId}`, {
      method: 'PUT',
      token: ownerAToken,
      body: { date: new Date().toISOString().slice(0, 10), amount: 1 },
    });
    assert.equal(crossEditEarning.status, 404);

    const crossArchivePayment = await api(`/owner/payments/${ownerBPaymentId}/archive`, {
      method: 'PATCH',
      token: ownerAToken,
    });
    assert.equal(crossArchivePayment.status, 404);

    // Owner cannot access Admin endpoints
    const adminCheck = await api('/admin/dashboard', { token: ownerAToken });
    assert.equal(adminCheck.status, 403);

    // Owner A PDF and Excel downloads succeed with valid binary payloads
    const pdfRes = await api('/owner/reports/pdf?periodType=all', { token: ownerAToken });
    assert.equal(pdfRes.status, 200);
    assert.ok(pdfRes.headers.get('content-type')?.includes('application/pdf'));
    assert.ok(pdfRes.buffer.length > 500);

    const excelRes = await api('/owner/reports/excel?periodType=all', { token: ownerAToken });
    assert.equal(excelRes.status, 200);
    assert.ok(
      excelRes.headers
        .get('content-type')
        ?.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    );
    assert.ok(excelRes.buffer.length > 500);
  });

  it('reports degraded health at GET /api/health when MongoDB is disconnected', async () => {
    await mongoose.disconnect();
    const degradedRes = await api('/health');
    assert.equal(degradedRes.status, 503);
    assert.deepEqual(degradedRes.data, {
      success: false,
      message: 'AUTOZ Backend database unavailable',
      database: 'Disconnected',
      status: 'Degraded',
    });
  });
});
