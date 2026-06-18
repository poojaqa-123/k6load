import http from 'k6/http';
import { sleep, check, group } from 'k6';
import { Rate, Trend , Counter} from 'k6/metrics';

const BASE_URL = 'https://quickpizza.grafana.com';
//const PASSWORD = '12345678';
const authenticationRate = new Rate('authentication_rate'); // 1,0,0,1,0 : 1 sucess, 0 failure for authentication is added to this rate metric
const successfulOrders = new Counter('successful_orders'); // to check for occurances

const configObj = JSON.parse(open('./test-configs.json'));
const userTemplate = JSON.parse(open('./users.json'));
const PASSWORD = userTemplate.password; // Access the password from the imported JSON


function getTestconfig(){
    const testType = __ENV.TEST_TYPE || 'smoke';
    const config = configObj[testType];
    console.log(`Running ${testType} test with config:`, config);
    return config;
}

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

const selectedConfig = getTestconfig();

export const options = {
    // vus:2,
    // duration: '2s',
    cloud: {
        // Project: Default project
        projectID: 7861020,
        distribution: {
             'amazon:us:ashburn': { loadZone: 'amazon:us:ashburn', percent: 100 },
         },
        // Test runs with the same name groups test runs together.
        name: 'Test E2E)'
    },
    stages: selectedConfig.stages,
    thresholds: selectedConfig.thresholds,
};

export function setup() {

    const apiCheck = http.get(`${BASE_URL}`);
    if(apiCheck.status === 0){
        console.error(`API is not reachable. Status: ${apiCheck.status}`);
        throw new Error('API is not reachable');
    }

    const testConfig = {
        testStartTime: new Date().toISOString(),
    }

    return testConfig;
}

export default function (data) {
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

export function teardown(data) {

}