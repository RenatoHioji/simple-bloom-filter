import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const SEED_COUNT = Number(__ENV.SEED_COUNT || 200);

const falsePositiveRate = new Rate('false_positive_rate');

export const options = {
  stages: [
    { duration: '10s', target: 20 },
    { duration: '20s', target: 20 },
    { duration: '5s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<100'],
    false_positive_rate: ['rate<0.02'],
  },
};

export function setup() {
  const headers = { 'Content-Type': 'application/json' };

  for (let i = 0; i < SEED_COUNT; i++) {
    const res = http.post(`${BASE_URL}/users`, JSON.stringify({ username: `seed_user_${i}` }), { headers });
    check(res, { 'seed user created': (r) => r.status === 201 });
  }

  return { seedCount: SEED_COUNT };
}

export default function (data) {
  const roll = Math.random();

  if (roll < 0.2) {
    const username = `vu_${__VU}_${__ITER}_${Date.now()}`;
    const res = http.post(
      `${BASE_URL}/users`,
      JSON.stringify({ username }),
      { headers: { 'Content-Type': 'application/json' } },
    );

    check(res, {
      'POST /users returns 201': (r) => r.status === 201,
    });
  } else if (roll < 0.6) {
    const idx = Math.floor(Math.random() * data.seedCount);
    const res = http.get(`${BASE_URL}/users/seed_user_${idx}/exists`);

    check(res, {
      'GET existing returns 200': (r) => r.status === 200,
      'zero false negatives': (r) => r.json('mightExist') === true,
    });
  } else {
    const missing = `missing_${__VU}_${__ITER}_${Math.random().toString(36).slice(2)}`;
    const res = http.get(`${BASE_URL}/users/${missing}/exists`);

    check(res, {
      'GET missing returns 200': (r) => r.status === 200,
    });

    if (res.status === 200) {
      falsePositiveRate.add(res.json('mightExist') === true);
    }
  }

  sleep(0.05);
}
