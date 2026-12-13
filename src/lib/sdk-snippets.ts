// Server-side HTTP examples. XPAY_API_URL includes /api/v1.
const body = JSON.stringify({ amount: 4200, currency: "EUR", reference: "DEMO-1043" });

export const sdkSnippets = {
  curl: `curl --fail-with-body --max-time 15 \\
  "$XPAY_API_URL/checkout/session" \\
  -H "x-api-key: $XPAY_TEST_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${body}'`,
  node: `// Node.js 20+, ES module
const res = await fetch(process.env.XPAY_API_URL + "/checkout/session", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-api-key": process.env.XPAY_TEST_KEY
  },
  body: JSON.stringify(${body}),
  signal: AbortSignal.timeout(15000)
});
if (!res.ok) throw new Error("Checkout HTTP " + res.status);
const { data } = await res.json();
console.log(data.checkoutUrl);`,
  python: `import json, os, urllib.request

request = urllib.request.Request(
    os.environ["XPAY_API_URL"] + "/checkout/session",
    data=b'${body}',
    headers={
        "Content-Type": "application/json",
        "x-api-key": os.environ["XPAY_TEST_KEY"]
    }
)
with urllib.request.urlopen(request, timeout=15) as response:
    print(json.load(response)["data"]["checkoutUrl"])`,
  php: `<?php
$ch = curl_init(getenv('XPAY_API_URL') . '/checkout/session');
curl_setopt_array($ch, [
  CURLOPT_POSTFIELDS => '${body}',
  CURLOPT_HTTPHEADER => [
    'Content-Type: application/json',
    'x-api-key: ' . getenv('XPAY_TEST_KEY')
  ],
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT => 15,
  CURLOPT_FAILONERROR => true
]);
$result = curl_exec($ch);
if ($result === false) throw new RuntimeException(curl_error($ch));
echo json_decode($result, true, 512, JSON_THROW_ON_ERROR)['data']['checkoutUrl'];`,
  go: `package main

import (
  "fmt"
  "net/http"
  "os"
  "strings"
  "time"
)

func main() {
  url := os.Getenv("XPAY_API_URL") + "/checkout/session"
  req, err := http.NewRequest("POST", url, strings.NewReader(\`${body}\`))
  if err != nil { panic(err) }
  req.Header.Set("Content-Type", "application/json")
  req.Header.Set("x-api-key", os.Getenv("XPAY_TEST_KEY"))
  client := http.Client{Timeout: 15 * time.Second}
  res, err := client.Do(req)
  if err != nil { panic(err) }
  defer res.Body.Close()
  fmt.Println(res.Status)
}`,
};
