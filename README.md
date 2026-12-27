# HydroMax Shop – ST0525 Database Systems CA1

An online shop for stainless steel bottles, built with Node.js, Express and PostgreSQL.
This assignment adds three features. The database logic for all of them is in PostgreSQL stored procedures and functions:

1. **Review management** – members create, view, update and delete reviews of products from their completed orders.
2. **Comment management** – members comment on reviews and reply to comments (nested replies).
3. **Admin dashboard** – administrators filter, sort and summarise sales order data.

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS version)
- [PostgreSQL](https://www.postgresql.org/) 18 with pgAdmin 4

## Setup

### 1. Database

1. In pgAdmin, create a database named `ecommerce`.
2. Restore the provided `ecommerce_restore.sql` backup into it (right-click `ecommerce` > **Restore**).
3. Open the Query Tool on `ecommerce` and run these files from the `ecommerce` folder, in this order:
   1. `review_comment_tables.sql` – creates the `review` and `review_comment` tables
   2. `functions_&_stored_procedures.sql` – creates all stored procedures and functions

   (`review_procedures.sql`, `comment_procedures.sql` and `dashboard_function.sql` contain the same routines, split by feature.)

### 2. Application

1. Go into the `ecommerce` folder:
   ```
   cd ecommerce
   ```
2. Create a `.env` file in the `ecommerce` folder (it is not included in the repository) with your own database login:
   ```
   PORT=3000
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=your_password
   DB_NAME=ecommerce
   JWT_SECRET=your_jwt_secret_key
   JWT_EXPIRES_IN=24h
   ```
3. Install dependencies:
   ```
   npm install
   ```
4. Start the app:
   ```
   npm run dev
   ```
5. Open http://localhost:3000/auth/login

## Test accounts

| Role  | Username    | Password   |
|-------|-------------|------------|
| Admin | `admin`     | `Password1!` |
| User  | `johnsmith` | `Password1!` |
| User  | `janetaylor`| `Password1!` |

## Pages

| Page | URL | Who |
|------|-----|-----|
| Products (click a product to see its reviews and nested comments) | `/product/retrieve` | User |
| Write a review | `/review/create` | User |
| My reviews | `/review/retrieve/all` | User |
| Update a review | `/review/update` | User |
| Delete a review | `/review/delete` | User |
| Sales order summary dashboard | `/admin/dashboard/salesOrderSummary` | Admin |

## Database routines

| Name | Type | Purpose |
|------|------|---------|
| `create_review` | Procedure | Create a review (only for products in the member's COMPLETED orders, one per product) |
| `update_review` | Procedure | Update the member's own review |
| `delete_review` | Procedure | Delete the member's own review; its comments are deleted by `ON DELETE CASCADE` |
| `get_reviews` | Function | Get all of a member's reviews |
| `create_comment` | Procedure | Create a comment or reply; a review's author cannot post a top-level comment on it but can reply |
| `get_comments` | Function | Get all comments on a review, with `parent_comment_id` for nesting |
| `delete_comment` | Procedure | Delete the member's own comment; its replies are deleted by `ON DELETE CASCADE` |
| `get_sale_order_summary` | Function | Join, filter, sort, group and total sales data for the admin dashboard |

All validation is done inside these routines. Their error messages are shown on the web pages.

## API routes added

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/review/create` | Create a review |
| GET | `/api/review/retrieve/all` | Get the logged-in member's reviews |
| PUT | `/api/review/update` | Update a review |
| DELETE | `/api/review/delete` | Delete a review |
| GET | `/api/review/retrieve/product/:productId` | Get all reviews for a product |
| POST | `/api/comment/create` | Create a comment or reply |
| GET | `/api/comment/retrieve/:reviewId` | Get the comments on a review |
| DELETE | `/api/comment/delete` | Delete a comment |
| GET | `/api/admin/dashboard/salesOrderSummary` | Get the sales order summary (admin only) |

All routes need a login token. The member's id is taken from the token, not from the request.