import http from 'k6/http';
import { check, sleep } from 'k6';

http.setResponseCallback(http.expectedStatuses({ min: 200, max: 399 }, 401, 403));

export const options = {
  scenarios: {
    validation_test: {
      executor: 'constant-vus',
      vus: 10,
      duration: '1m',
    },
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