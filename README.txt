NERIKA BEAUTY & HAIR — WEBSITE FILES

OPENING
1. Extract this ZIP.
2. Open the extracted folder in VS Code.
3. Open index.html in your browser, or use VS Code Live Server.
4. Keep index.html, style.css, script.js and the images folder together.

ADDING REAL PRODUCT PHOTOS AND PRICES
1. Put each photo inside the images folder. Example filename: knotless-braids.jpg
2. Open script.js and find: const PRODUCTS = [];
3. Replace that line with entries in this format:

const PRODUCTS = [
  {
    id: "braids-001",
    name: "Exact product name",
    category: "Braids",
    price: 1500,
    image: "images/knotless-braids.jpg",
    description: "Short product description"
  },
  {
    id: "perfume-001",
    name: "Exact perfume name",
    category: "Perfumes",
    price: 2500,
    image: "images/perfume-name.jpg",
    description: "Short product description"
  }
];

Use only real names/prices confirmed by Nerika. Categories must be exactly Braids or Perfumes. Give every product a unique id. Price is a number only (no KSh). Make sure the image path matches the filename exactly. Separate product objects with commas. Save script.js and refresh the browser.

CURRENT VERSION
- Catalogue is intentionally empty until real stock information is supplied.
- Hero and collection photos are temporary inspiration images, not actual stock photos.
- Product filters, shopping bag/cart and WhatsApp enquiry checkout are ready for products.
- WhatsApp enquiry does not take payment, reserve stock or confirm an order.
- Sunday opening hours were not provided, so the page says to enquire.
- WhatsApp is formatted as 254183158699 from the supplied 0183158699 number; test it before publishing.
- Get the owner's approval for the website, photos, contact details, products and prices before making it public.
- This is the front-end stage only; no database or admin login is included yet.

NEXT STAGE
We can later connect Supabase and build a secure owner dashboard so products and photos can be managed without editing code.


SUPABASE-CONNECTED VERSION
- Open index.html for the public website.
- Open admin.html for the private owner dashboard.
- The public catalogue loads products where available = true from Supabase.
- Sign in to admin.html with the email/password created in Supabase Authentication.
- The dashboard checks the public.is_admin() function before showing management tools.
- Product photos upload to the public product-images storage bucket.
- config.js contains the project URL and publishable key. A publishable key is intended for browser use; never put a service_role / secret key in frontend files.
- The database, RLS policies, admin_users table, is_admin() function and storage policies must already be created in Supabase.
- Product categories must be Braids or Perfumes.
- Add only real products, accurate prices and photos approved by the store owner.
- Test WhatsApp checkout before publishing. It sends an enquiry only; it does not take payment or reserve stock.
- Keep the website private until the business owner approves the site and its content.


GOING LIVE + INSTALLABLE APP (PWA)
- The site is now an installable app: manifest.webmanifest, sw.js and icons are in the folder. Upload the WHOLE folder to your host (Cloudflare Pages / Netlify). It must be served over https for install to work.
- Android Chrome shows an "INSTALL APP" button on the site; iPhone: Safari > Share > Add to Home Screen.
- After going live, add your live web address to Supabase > Authentication > URL Configuration (Site URL) so admin sign-in works.
- Supabase free projects pause after about a week with little activity. Open the live site or dashboard at least weekly, or upgrade to Pro.


CUSTOMER ACCOUNTS — NEW
- index.html is now the first page visitors see. It provides customer sign-in and account creation.
- After a successful sign-in, customers are sent to shop.html. Direct visits to shop.html require a signed-in customer session.
- admin.html remains a separate owner/admin login. Customer sign-up does NOT grant admin permissions.
- Customer accounts use Supabase Auth. The name is stored as auth user metadata; no new database table or broad database permissions are required for this stage.
- Existing products, product images, catalogue categories, and admin dashboard are preserved.

SUPABASE AUTH SETTINGS — REQUIRED BEFORE TESTING
1. Open Supabase Dashboard for the Nerika project.
2. Go to Authentication → URL Configuration.
3. Set Site URL to your website's actual origin when hosted. During local testing with Live Server, use http://127.0.0.1:5500 (adjust the port if yours differs).
4. Under Redirect URLs, add http://127.0.0.1:5500/** for local testing. Add your eventual HTTPS domain with /** when you publish.
5. Go to Authentication → Providers → Email and make sure Email provider is enabled.
6. For real customer use, leave email confirmation enabled. Supabase sends a confirmation email after registration. The email link returns to index.html.
7. In Authentication → Email Templates, you may customise the confirmation email later.

IMPORTANT
- Do not add customers to public.admin_users. Only the trusted store administrator should be listed there.
- Do not put a Supabase service_role or secret key in config.js. The existing publishable key is appropriate for browser use.
- If the project is still configured to auto-confirm every new user, turn that off before inviting real customers.
- Test sign-up with an email address you control, confirm the email, then sign in. Also test the existing owner account at admin.html.
- This first account stage does not yet store order history or saved addresses; those can be added later with customer-only Row Level Security policies.


CUSTOMER CHECKOUT + ORDER HISTORY + OWNER ORDER MANAGEMENT
1. In Supabase Dashboard, open SQL Editor and run the entire supabase_orders_setup.sql file once.
2. This creates orders and order_items tables, RLS policies, and the create_customer_order() RPC.
3. Customers must be signed in to place orders. Checkout collects name and phone, uses store pickup only, and records cash-at-pickup.
4. Customers use MY ORDERS or account.html to see their order history and current status.
5. Owner signs in at admin.html. The Customer orders section appears below product management. Owner can update order status and mark cash paid after collection.
6. Suggested flow: Awaiting confirmation → Confirmed → Preparing order → Ready for collection → Completed. Cancelled is available if needed.
7. No delivery, delivery address, online payment or M-PESA is included in this phase.
8. SQL assumes public.products.id is UUID and public.is_admin() already exists. If SQL reports an error, stop and share the exact error.
9. Test with a customer account and a test product before accepting real orders. Verify customers cannot access other customers' orders.


WHATSAPP ORDER NOTIFICATION — NEW
- After a customer successfully places an order, the site saves it to Supabase first.
- The site then opens WhatsApp addressed to the configured store number (254183158699) with the order reference, customer contact, item list, total, pickup method and payment method pre-filled.
- The customer must tap Send in WhatsApp. A normal wa.me link cannot silently send messages.
- If the browser blocks the new tab, a fallback WhatsApp link appears in the checkout status.
- Test the configured WhatsApp destination with the store owner before publishing.
