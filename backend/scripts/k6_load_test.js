import { check, sleep } from "k6";
import http from "k6/http";

export const options = {
  stages: [
    { duration: "10s", target: 10 },
    { duration: "20s", target: 25 },
    { duration: "10s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<250"],
  },
};

const BASE_URL = __ENV.BASE_URL || "http://127.0.0.1:8000";

export function setup() {
  const email = `k6-${Date.now()}@example.com`;
  const reg = http.post(
    `${BASE_URL}/auth/register`,
    JSON.stringify({ email, password: "StrongPassword123!" }),
    { headers: { "Content-Type": "application/json" } }
  );
  return { token: reg.json("access_token") };
}

export default function (data) {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${data.token}`,
  };
  const res = http.post(
    `${BASE_URL}/alerts`,
    JSON.stringify({
      source: "k6-load-test",
      text: `Load test alert ${__VU}-${__ITER}`,
    }),
    { headers }
  );
  check(res, {
    "status is 201": (r) => r.status === 201,
  });
  sleep(0.1);
}
