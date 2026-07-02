import http from 'k6/http';
import { check, sleep } from 'k6';

http.setResponseCallback(http.expectedStatuses({ min: 200, max: 399 }, 401, 403));

const scenarioName = __ENV.K6_SCENARIO || 'validation';

const scenarios = {
  validation: {
    executor: 'constant-vus',
    vus: 10,
    duration: '1m',
  },

  endurance_100: {
    executor: 'constant-vus',
    vus: 100,
    duration: '15m',
  },

  endurance_500: {
    executor: 'constant-vus',
    vus: 500,
    duration: '30m',
  },

  spike_1000: {
    executor: 'ramping-vus',
    stages: [
      { duration: '2m', target: 100 },
      { duration: '2m', target: 1000 },
      { duration: '2m', target: 1000 },
      { duration: '2m', target: 0 },
    ],
  },
};

const selectedScenario = scenarios[scenarioName] || scenarios.validation;

export const options = {
  scenarios: {
    selected_test: selectedScenario,
  },
  thresholds: {
    http_req_failed: ['rate<0.20'],
    http_req_duration: ['p(95)<3000'],
  },
};

export default function () {
  const frontendRes = http.get('http://frontend');
  check(frontendRes, {
    'frontend is reachable': (r) => r.status === 200,
  });

  const adminRes = http.get('http://admin');
  check(adminRes, {
    'admin is reachable': (r) => r.status === 200,
  });

  const backendRes = http.get('http://backend:8089/backend/api/offers');
  check(backendRes, {
    'backend is reachable or protected': (r) =>
      r.status === 200 || r.status === 401 || r.status === 403,
  });

  sleep(1);
}