
The existing application already includes product management, product APIs, shopping functionality, and an admin dashboard.

**Important:** Customer authentication has not been implemented yet.

Your task is to integrate customer authentication and guest-first shopping functionality into the existing application without rebuilding or damaging existing features.

## 1. Main Objective

Implement a Guest-First E-commerce System with Optional Customer Authentication.

When a customer visits the website:

- They should immediately access the homepage.
- No login or signup should be required.
- They can browse products and categories.
- They can view product details.
- They can add products to their shopping cart.
- They can proceed to checkout as a guest.
- They can optionally create an account or log in.

Authentication should only be required for customer account-related functionality.

## 2. Customer Roles

Support three access types:

### Guest

- Browse products.
- Search and filter products.
- View product details.
- Add products to cart.
- Update and remove cart items.
- Complete guest checkout.
- Access their order through secure guest order tracking.

### Customer

- All guest shopping functionality.
- Register and log in.
- Log out.
- Manage their profile.
- Manage saved shipping addresses.
- View their order history.
- View individual order details.

### Admin

- Preserve existing admin authentication.
- Preserve existing admin authorization.
- Continue managing products and inventory.
- Manage customer orders.
- Update order statuses.
- Never allow customers to access admin functionality.

## 3. Customer Authentication

Implement:

- Customer signup.
- Customer login.
- Customer logout.
- Password hashing using a secure password-hashing algorithm such as Argon2id or bcrypt.
- Database-backed sessions.
- Secure HTTP-only cookies.
- Server-side authentication validation.
- Role-based authorization.

Use the existing session architecture if one is already implemented.

Do not introduce a second conflicting authentication system.

Customer and admin sessions must remain compatible with the existing project.



## 4. Guest-to-Customer Cart Merging

When a guest logs in or registers:

- Retrieve the guest cart.
- Retrieve the existing customer cart.
- Merge both carts.
- Combine quantities for identical product variants.
- Keep different colors and sizes as separate cart items.
- Validate current stock and quantity limits.
- Prevent duplicate or invalid cart items.
- Clear or invalidate the previous guest cart identity after successful merging.

Do not silently discard valid cart items.

##

### Authenticated checkout

- Retrieve customer information where available.
- Allow editing shipping information.
- Allow selecting saved addresses if implemented.

### Backend validation

Before creating an order:

1. Validate cart ownership.
2. Validate product IDs.
3. Validate product availability.
4. Validate selected variants.
5. Fetch actual prices from MongoDB.
6. Calculate subtotal and total on the server.
7. Validate stock.
8. Create the order.
9. Deduct inventory safely.
10. Return an order confirmation.

Use MongoDB transactions where supported. If transactions are unavailable, use an appropriately designed conditional inventory update and rollback strategy.

Prevent duplicate orders caused by repeated checkout requests using idempotency protection.

## 7. Order Management

Extend the existing order functionality rather than creating duplicate order systems.

Orders should support both:

- Guest orders without a user ID.
- Authenticated customer orders associated with a user ID.

Store purchase-time product snapshots, including:

- Product name.
- Product ID.
- Price.
- Quantity.
- Selected color.
- Selected size.

Preserve the purchase-time shipping and total information.

Guest order tracking must use secure access verification. Never expose order details based only on an easily guessed order number.

Allow verified guest orders to be associated with a customer account later if appropriate.

Keep all existing public storefront routes accessible without login.

Do not redirect guests to login when visiting the homepage, products, categories, or cart.

## 9. API Architecture

Use Next.js Route Handlers.

Implement or extend endpoints for:

### Authentication

- POST `/api/auth/signup`
- POST `/api/auth/login`
- POST `/api/auth/logout`

### Customer account

- GET `/api/account/profile`
- PATCH `/api/account/profile`
- GET `/api/account/orders`

### Guest and customer cart

- GET `/api/cart`
- POST `/api/cart/items`
- PATCH `/api/cart/items/[id]`
- DELETE `/api/cart/items/[id]`

### Checkout

- POST `/api/checkout`

Reuse existing product and order APIs whenever possible.

Do not create duplicate endpoints unnecessarily.

## 10. Security Requirements

- Validate every request on the server.
- Hash passwords securely.
- Protect sessions using HTTP-only cookies.
- Implement appropriate CSRF and origin protections.
- Protect customer routes with authentication middleware or server-side authorization.
- Protect admin routes with existing admin authorization.
- Verify cart ownership.
- Verify order ownership.
- Prevent mass assignment.
- Prevent users from changing their own roles.
- Never trust frontend prices.
- Prevent inventory overselling.
- Avoid leaking sensitive customer information.
- Apply appropriate login rate limiting.

## 11. Database Design

Inspect existing Mongoose models before creating or modifying schemas.

Reuse existing:

- Product model.
- User model, if available.
- Order model.
- Session model, if available.

Add or extend only what is necessary.

Ensure appropriate indexes, including indexes for guest cart identity, user cart ownership, sessions, and order lookup.

Do not duplicate collections or create unnecessary models.

## 12. Implementation and Workflow Rules

**VERY IMPORTANT: Work incrementally and do not rush.**

Before changing any code:

1. Inspect the complete existing project structure.
2. Review existing authentication and authorization logic.
3. Review Mongoose models.
4. Review existing product, cart and order APIs.
5. Review the existing admin dashboard.
6. Identify conflicts and dependencies.
7. Prepare a detailed implementation plan.

Then STOP and present:

- Existing functionality analysis.
- Files that need modification.
- New files required.
- Database changes.
- API changes.
- Security considerations.
- Potential breaking changes.
- Implementation sequence.

Wait for my explicit approval before writing or modifying code.

After approval:

- Implement one phase at a time.
- Explain the purpose of each change.
- Preserve existing UI and business logic.
- Test each phase before proceeding.
- Report modified files.
- Report any errors and their solutions.
- Never claim a feature is working without testing it.

## 13. Final Acceptance Criteria

The implementation is complete only when:

1. Customers can browse the store without login.
2. Customers can add products to a guest cart.
3. Guest carts persist after browser refresh and restart.
4. Guests can complete checkout.
5. Customers can optionally register and log in.
6. Guest carts merge correctly after authentication.
7. Customers can view only their own account orders.
8. Guests can securely track their orders.
9. Admin functionality continues working.
10. Existing product management remains unaffected.
11. Checkout uses server-verified prices and stock.
12. Duplicate orders and inventory overselling are prevented.

**Start with project inspection and architecture analysis only. Do not write code until I approve the proposed changes.**
