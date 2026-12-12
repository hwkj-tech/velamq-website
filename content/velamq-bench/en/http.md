# HTTP load testing

Use the built-in health endpoint to check request rates and status handling, then switch to an HTTP or HTTPS endpoint you have permission to test.

## Run a local check

This example assumes Bench listens on `127.0.0.1:8088`. The Bench service sends the traffic. Even if you open the console on another computer, the loopback address points to the service host. Adjust the URL if you changed the listening port.

1. Open Workbench and select HTTP. Set the method to `GET` and Request URL to `http://127.0.0.1:8088/api/v2/health`.
2. Set Timeout to `1000` ms and Expected status to `200`.
3. In Load profile, select Total rate. Set Concurrent users to 2 and Duration to 5 seconds. Choose Flat and set Target rate to 10 RPS.
4. Click Start test. In the run details, watch requests per second, successful replies and errors.

The endpoint returns `{"status":"ok"}`. On a healthy local setup, expect about 50 requests in 5 seconds, a growing count of successful replies and zero errors. Startup and shutdown affect the count. Bench may cancel requests still in flight when the test ends.

## Send a JSON request

Keep the same URL and change the method to `POST`. In Headers, add `Content-Type` with the value `application/json`. Paste this JSON into Body.

```json
{"device":"sensor-01","temperature":23.5}
```

The health endpoint returns `200` and ignores the application fields. To verify error counting, change Expected status to `201` and run the test again. Each response should count as an error. Then restore `200` or clear the field.

## Configure your own endpoint

| Parameter | How to set it |
| --- | --- |
| Method and URL | Choose `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD` or `OPTIONS`. Enter the full `http://` or `https://` URL without credentials or a `#` fragment. |
| Headers and body | Up to 128 headers with unique, case-insensitive names. The client manages fields such as `Host` and `Content-Length`. Bench sends the body as written in UTF-8, up to 1 MiB. |
| Expected status | Leave blank to accept all 2xx responses. Set one integer from 100 to 599 for an exact match. The client does not follow redirects. |
| Timeout | Defaults to 5000 ms. The range is 1–300000 ms and covers sending the request and reading the entire response. |
| Advanced | Client launches per second controls how quickly users join. Sample interval defaults to 1000 ms and accepts 1–60000 ms. |

Bench pools connections. Each user handles one request at a time. Total rate is shared by all users in this workload. With Per client, the two users in this example each target 10 RPS, for a combined target of 20 RPS.

Request headers, query parameters and bodies can appear in local run history and exported bundles. Use test credentials and check the configuration before sharing.

## Troubleshooting

- The run completed with errors. Check the logs for timeouts or unexpected status codes. For `301` or `302` responses, try the final destination URL.
- Throughput is below target. Check response times and concurrency. With an average response time of 500 ms, two users can complete about four requests per second.
- HTTPS connections fail. Check that the certificate matches the hostname and the Bench host trusts the certificate chain.
