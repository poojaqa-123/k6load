import http from 'k6/http';
import { sleep, check, group } from 'k6';

const BASE_URL = 'https://quickpizza.grafana.com';
const PASSWORD = '12345678';
// const authenticationRate = new Rate('authentication_rate'); 

function randomString(length) {
  // More characters, same length
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';

  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * charset.length);
    result += charset[randomIndex];
  }

  return result;
}


export const options = {
    // vus:2,
    // duration: '2s',
   stages: [
        { duration: '2s', target: 2 }, // Ramp up to 2 users in 2 seconds
        { duration: '5s', target: 5 }, // Ramp up to 5 users in 5 seconds
        { duration: '3s', target: 0 }, // In next 3 seconds, ramp down to 0 users
    ],
    thresholds: {
        'http_req_duration': ['p(95) <= 400'], // 99% of requests should be less than 400ms
        'http_req_failed': ['rate <= 0.05'], // Failures should be less than 1%
        'checks': ['rate > 0.9'], // 90% of checks should be successful
        'authentication_rate': ['rate >= 0.9'], // At least 90% of authentications should succeed
    },
};

export default function () {
    let USERNAME = `pooja_${randomString(7)}1`;

    group('User Registration', function () {
        let userRegister = false
        const registerPayload = {
            username: USERNAME,
            password: PASSWORD,
        };

        const params = {
            'Content-Type': 'application/json',
        };
        const regResponse = http.post(`${BASE_URL}/api/users`, JSON.stringify(registerPayload), { params });

        userRegister = check(regResponse, {
            'status is 201': (regResponse) => {
                return regResponse.status === 201;
            }
        });

        if (!userRegister) {
            console.error(`User registration failed: ${regResponse.status} - ${regResponse.body}`);
        }

    });

    group('User Login', function () {
        let userAuthenticated = false
        const loginPayload = {
            username: USERNAME,
            password: PASSWORD,
        };

        const loginResponse = http.post(
            `${BASE_URL}/api/users/token/login`, 
            JSON.stringify(loginPayload), 
            { headers: { 'Content-Type': 'application/json' }  }
        );

        userAuthenticated = check(loginResponse, {
            'status is 200': (loginResponse) => {
                return loginResponse.status === 200;
            },
            'token is present': (loginResponse) => {
              return loginResponse.json('token') !== undefined;
            },
            'token is valid string': (r) => typeof r.json('token') === 'string' && r.json('token').length > 0,
        });

    if (userAuthenticated) {
      const authToken = loginResponse.json('token');
    //   authenticationRate.add(1); // Record successful authentication
      console.log(`🔐 User authenticated successfully: ${USERNAME}`);
    } else {
    //   authenticationRate.add(0); // Record failed authentication
      console.error(`❌ Authentication failed: USER : ${USERNAME} - ${loginResponse.status} - ${loginResponse.body}`);
      return; // Exit early if authentication fails
    }
    });
};