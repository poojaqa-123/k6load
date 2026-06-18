import { browser } from 'k6/browser';
import http from 'k6/http';
import { sleep, check, group } from 'k6';

export const options = {

    scenarios: {
        ui: {

            executor: 'shared-iterations',
            // vus: 1,
            // iterations: 1,
            // maxDuration: '30s',
            vus: 2,
            iterations: 4,
            maxDuration: '1m',
            exec: 'browserTest',
            options: {
                browser: {
                    headless: false,
                    type: 'chromium',
                }

            }

        },

        backendStress: {
            executor: 'constant-vus',
            exec: 'backendStress',
            // vus: 1,
            // duration: '1s',
            vus: 10,
            duration: '1m',

        }

    },

    thresholds: { 

        'checks' : ['rate == 1.0'],
        'browser_web_vital_fcp' : ['p(95) < 2000'], // First Content
        'browser_web_vital_lcp{url:https://rahulshettyacademy.com/locatorspractice/}' : ['p(95) < 2500'], // Main/Largest Content
        'browser_web_vital_cls' : ['p(95) < 0.1'], // LAyout Stability
        // 'browser_web_vital_fid' : ['p(95) < 100'], // Interactivity Javascript
        'browser_web_vital_ttfb' : ['p(95) < 2000'], // Time to First Byte : server response time
       


    }



}

export async function browserTest() {
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('https://rahulshettyacademy.com/locatorspractice/');
    await page.locator("#inputUsername").fill("rahul");
    console.log("Filling password");
    await page.locator(`//input[@placeholder='Password']`).fill("rahulshettyacademy");
    console.log("clicking checkbox Remember my username");
    await page.locator("#chkboxOne").click();
    console.log("clicking checkbox  I agree to the terms and privacy policy.");
    await page.locator("#chkboxTwo").click();
    console.log("clicking Sign In button");
    await page.getByRole("button", { name: "Sign In" }).click();
    console.log("Navigation completed successfully");

    // await page.waitForTimeout(2000)
    await page.waitForLoadState('networkidle');

    const headerText = await page.getByText("Welcome to").textContent();

    check(headerText, {
        'Header text includes Rahul Shetty Academy': (text) => {
            return text.includes("Rahul Shetty Academy");
        }
    });

    await page.close();
    await context.close();

}

export async function backendStress() {

    const res = await http.get("https://rahulshettyacademy.com/locatorspractice/");

    check(res,{
        'Status code is 200':  (res) => res.status === 200,
    });
        

   
}