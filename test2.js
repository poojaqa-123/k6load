import http from 'k6/http';
import { sleep, check } from 'k6';
import { Trend } from 'k6/metrics';

const pizaaResponseTime = new Trend('pizaa_response_time');
const pizaaRequestTime = new Trend('pizaa_request_time');
export const options = {
    stages: [
        { duration: '2s', target: 2 }, // Ramp up to 2 users in 2 seconds
        { duration: '5s', target: 5 }, // Ramp up to 5 users in 5 seconds
        { duration: '3s', target: 0 }, // In next 3 seconds, ramp down to 0 users

    ],

    thresholds: {
        'http_req_duration': ['p(95) <= 400'], // 99% of requests should be less than 400ms
        'http_req_failed': ['rate <= 0.01'], // Failures should be less than 1%
        'checks': ['rate > 0.9'], // 90% of checks should be successful
        'http_req_duration{ name:"api" }': ['p(95) <= 400'],
        'http_req_failed{ name:"api" }': ['rate <= 0.01'],
        'pizaa_response_time': ['p(95) <= 300'],
        'pizaa_request_time': ['p(95) <= 300'],
    },
};

export default function () {
    const response = http.get('https://quickpizza.grafana.com/');
    // Custome metrics

    pizaaResponseTime.add(response.timings.waiting);
    pizaaRequestTime.add(response.timings.sending);
    check(response, {
        'status is 200': (r) => r.status === 200,
        'body contains Pizza': (r) => {
            // print(r.body);
            r.body.includes('Pizza');

        }
    });

    // tagging
    http.get('https://quickpizza.grafana.com/api/pizzas', {
        tags: {
            name: 'api',
        }
    });
    sleep(1);
}