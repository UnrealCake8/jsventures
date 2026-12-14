# JS Ventures review build

Run python3 build.py to refresh the HTML and offer catalogue after editing the templates. Publish only the HTML, JS, site.css and logo.svg. Never serve the SQLite database or private operator files. Prices and scope are draft estimates. Confirm policies, pricing, domain and processing arrangements before launch.

Requests open WhatsApp or email with a draft. Sending is deliberate. There is no card collection, automatic payment verification or recurring debit. Confirm scope first and arrange Ziina links manually. Record a payment only after verifying it with the processor.

## Optional order service

Mount orders:application at POST /api/order using a Python WSGI host behind HTTPS on the same origin. Set JSV_DB to a private persistent path outside the project. Configure request limits, backups, deletion and access controls before accepting customer information. Static hosting alone cannot track orders. The development listener runs with python3 orders.py serve on loopback port 8098.

After confirming a quote use the operator CLI with a service name and a positive whole AED total. Keep the returned operator ID. Supply the random private access code directly to the customer via a verified channel. Anyone with this code can review and approve this order. The portal is per order, without customer logins. Use only protected HTTPS file links. Do not include sensitive personal information in service names.

```
python3 orders.py new "One-page website" 349
python3 orders.py OPERATOR_ID paid deposit
python3 orders.py OPERATOR_ID draft https://example.org/private-draft
# Customer chooses approve or revise on portal.html. Repeat draft for revisions.
python3 orders.py OPERATOR_ID paid balance
python3 orders.py OPERATOR_ID deliver https://example.org/private-delivery
```

The four languages refer to customer support. The current site copy is in English.
