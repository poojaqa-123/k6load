import http from 'k6/http';
import { sleep, check, group } from 'k6';
import { Rate, Trend , Counter} from 'k6/metrics';

const BASE_URL = 'https://quickpizza.grafana.com';
const PASSWORD = '12345678';
const authenticationRate = new Rate('authentication_rate'); // 1,0,0,1,0 : 1 sucess, 0 failure for authentication is added to this rate metric
const successfulOrders = new Counter('successful_orders'); // to check for occurances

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
    cloud: {
        // Project: Default project
        projectID: 7861020,
        distribution: {
             'amazon:us:ashburn': { loadZone: 'amazon:us:ashburn', percent: 34 },
         },
        // Test runs with the same name groups test runs together.
        name: 'Test E2E)'
    },
   stages: [
        { duration: '2s', target: 2 }, // Ramp up to 2 users in 2 seconds
        { duration: '5s', target: 5 }, // Ramp up to 5 users in 5 seconds
        { duration: '3s', target: 0 }, // In next 3 seconds, ramp down to 0 users
    ],
    thresholds: {
        'http_req_duration': ['p(95) <= 400'], // 99% of requests should be less than 400ms
        'http_req_failed': ['rate <= 0.05'], // Failures should be less than 1%
        'checks': ['rate > 0.9'], // 90% of checks should be successful
        'group_duration{group:::Order management}': ['p(95) <= 1000'], // 95% of Order management group requests should be less than 500ms
        'authentication_rate': ['rate >= 0.9'], // At least 90% of authentications should succeed
        'successful_orders': ['count >= 5'], // At least 5 orders should be created successfully
    },
};

export default function () {
    let USERNAME = `pooja_${randomString(7)}1`;
    let authToken = null; // Initialize authToken variable
    let orderCreated = false; // Flag to track order creation success
    let orderId = null; // Variable to store created order ID
    let orderRetrieved = false; // Flag to track order retrieval success

    group('User Registration', function () {
        let userRegister = false
        const registerPayload = {
            username: USERNAME,
            password: PASSWORD,
        };

        const params = {
            headers: {
                'Content-Type': 'application/json',
            },
        };
        const regResponse = http.post(`${BASE_URL}/api/users`, JSON.stringify(registerPayload), params);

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
        authToken = loginResponse.json('token');
        authenticationRate.add(1); // Increment success count for authentication
       
        console.log(`User authenticated successfully: ${USERNAME}`);
        } else {
        
        console.error(`Authentication failed: USER : ${USERNAME} - ${loginResponse.status} - ${loginResponse.body}`);
        authenticationRate.add(0); // Increment failure count for authentication
        return; // Exit early if authentication fails
        }
    });

    group('Order management', function () {
        if (!authToken) {
            console.error('No auth token available; skipping order creation');
            return;
        }

        const params = {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`,
            },
        };

        const orderPayload = {
            maxCaloriesPerSlice: 1000,
            mustBeVegetarian: true,
            excludedIngredients: [],
            excludedTools: ['Pizza cutter'],
            maxNumberOfToppings: 5,
            minNumberOfToppings: 2,
            customName: 'Hello'
        };

        const orderCreationResponse = http.post(`${BASE_URL}/api/pizza`, JSON.stringify(orderPayload), params);

        orderCreated = check(orderCreationResponse, {
            'order creation status is 200': (r) => r.status === 200,
            'order id is present': (r) => r.json('pizza.id') !== undefined,
            'order name matches': (r) => r.json('pizza.name') === orderPayload.customName,
        });

        if (orderCreated) {
            successfulOrders.add(1); // Increment successful order count
            orderId = orderCreationResponse.json('pizza.id');
            console.log(`Order created successfully with ID: ${orderId}`);
        } 
        else {
            console.error(`Order creation failed: ${orderCreationResponse.status} - ${orderCreationResponse.body}`);
        }





    });

    group('Order Retrieval', function () {
        if (!authToken) {
            console.error('No auth token available; skipping order retrieval');
            return;
        }

        if (!orderId) {
            console.error('No order ID available; skipping order retrieval');
            return;
        }

        const params = {
            headers: {
                'Authorization': `Bearer ${authToken}`,
            },
        };

        const orderRetrievalResponse = http.get(`${BASE_URL}/api/pizza/${orderId}`, params);
            
        orderRetrieved = check(orderRetrievalResponse, {
            'order retrieval status is 200': (r) => r.status === 200,
            'retrieved order id matches': (r) => r.json('id') === orderId,
        });

        if (orderRetrieved) {
            console.log(`Order retrieved successfully with ID: ${orderId} for user: ${USERNAME} `);
        }
        else {
            console.error(`Order retrieval failed for user ${USERNAME}: ${orderRetrievalResponse.status} - ${orderRetrievalResponse.body}`);
        }

    sleep(0.5); // Simulate user think time

    });



}