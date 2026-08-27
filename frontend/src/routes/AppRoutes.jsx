import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/layout/ProtectedRoute.jsx';

// Wraps a page in a permission-gated ProtectedRoute.
const priv = (permissions, node) => (
  <ProtectedRoute permissions={permissions}>{node}</ProtectedRoute>
);

// The full set of module routes shared by the "/", "/manager" and "/staff"
// workspaces. Each workspace differs only by its parent role gate and its
// index dashboard; the module routes are identical so navigation links that
// are prefixed with the active workspace base always resolve correctly.
const buildModuleRoutes = () => [
  <Route key="admin-users" path="admin/users" element={priv('manage_users', <Users />)} />,
  <Route key="admin-users-create" path="admin/users/create" element={priv('manage_users', <UsersCreate />)} />,
  <Route key="admin-users-edit" path="admin/users/:id/edit" element={priv('manage_users', <UsersEdit />)} />,
  <Route key="admin-roles" path="admin/roles" element={priv('manage_roles', <Roles />)} />,
  <Route key="admin-roles-create" path="admin/roles/create" element={priv('manage_roles', <RolesCreate />)} />,
  <Route key="admin-roles-edit" path="admin/roles/:id/edit" element={priv('manage_roles', <RolesEdit />)} />,
  <Route key="admin-settings" path="admin/settings" element={priv('manage_settings', <Settings />)} />,

  <Route key="categories" path="categories" element={priv('manage_categories', <Categories />)} />,
  <Route key="categories-create" path="categories/create" element={priv('manage_categories', <CategoryCreate />)} />,
  <Route key="categories-edit" path="categories/:id/edit" element={priv('manage_categories', <CategoryEdit />)} />,
  <Route key="brands" path="brands" element={priv('manage_brands', <Brands />)} />,
  <Route key="brands-create" path="brands/create" element={priv('manage_brands', <BrandCreate />)} />,
  <Route key="brands-edit" path="brands/:id/edit" element={priv('manage_brands', <BrandEdit />)} />,

  <Route key="sales" path="sales" element={priv('manage_sales', <Sales />)} />,
  <Route key="sales-detail" path="sales/:id" element={priv('manage_sales', <SaleDetail />)} />,
  <Route key="products" path="products" element={priv(['manage_products', 'view_products'], <Products />)} />,
  <Route key="products-create" path="products/create" element={priv(['manage_products', 'view_products'], <ProductCreate />)} />,
  <Route key="products-edit" path="products/:id/edit" element={priv(['manage_products', 'view_products'], <ProductEdit />)} />,
  <Route key="products-detail" path="products/:id" element={priv(['manage_products', 'view_products'], <ProductDetail />)} />,
  <Route key="inventory" path="inventory" element={priv(['manage_inventory', 'view_inventory'], <Inventory />)} />,
  <Route key="inventory-adjust" path="inventory/adjust" element={priv(['manage_inventory', 'view_inventory'], <InventoryAdjust />)} />,
  <Route key="inventory-detail" path="inventory/:id" element={priv(['manage_inventory', 'view_inventory'], <InventoryDetail />)} />,

  <Route key="customers" path="customers" element={priv(['manage_customers', 'view_customers'], <Customers />)} />,
  <Route key="customers-create" path="customers/create" element={priv(['manage_customers', 'view_customers'], <CustomerCreate />)} />,
  <Route key="customers-edit" path="customers/:id/edit" element={priv(['manage_customers', 'view_customers'], <CustomerEdit />)} />,
  <Route key="customers-detail" path="customers/:id" element={priv(['manage_customers', 'view_customers'], <CustomerDetail />)} />,
  <Route key="orders" path="orders" element={priv(['manage_orders', 'view_orders'], <Orders />)} />,
  <Route key="orders-create" path="orders/create" element={priv(['manage_orders', 'view_orders'], <OrderCreate />)} />,
  <Route key="orders-detail" path="orders/:id" element={priv(['manage_orders', 'view_orders'], <OrderDetail />)} />,

  <Route key="suppliers" path="suppliers" element={priv(['manage_suppliers', 'view_suppliers'], <Suppliers />)} />,
  <Route key="suppliers-create" path="suppliers/create" element={priv(['manage_suppliers', 'view_suppliers'], <SupplierCreate />)} />,
  <Route key="suppliers-edit" path="suppliers/:id/edit" element={priv(['manage_suppliers', 'view_suppliers'], <SupplierEdit />)} />,
  <Route key="suppliers-detail" path="suppliers/:id" element={priv(['manage_suppliers', 'view_suppliers'], <SupplierDetail />)} />,
  <Route key="purchases" path="purchases" element={priv('manage_purchases', <Purchases />)} />,
  <Route key="purchases-create" path="purchases/create" element={priv('manage_purchases', <PurchaseCreate />)} />,
  <Route key="purchases-edit" path="purchases/:id/edit" element={priv('manage_purchases', <PurchaseEdit />)} />,
  <Route key="purchases-detail" path="purchases/:id" element={priv('manage_purchases', <PurchaseDetail />)} />,

  <Route key="expenses" path="expenses" element={priv('manage_expenses', <Expenses />)} />,
  <Route key="expenses-create" path="expenses/create" element={priv('manage_expenses', <ExpenseCreate />)} />,
  <Route key="expenses-edit" path="expenses/:id/edit" element={priv('manage_expenses', <ExpenseEdit />)} />,

  <Route key="branches" path="branches" element={priv('manage_branches', <Branches />)} />,
  <Route key="branches-create" path="branches/create" element={priv('manage_branches', <BranchCreate />)} />,
  <Route key="branches-edit" path="branches/:id/edit" element={priv('manage_branches', <BranchEdit />)} />,
  <Route key="branches-detail" path="branches/:id" element={priv('manage_branches', <BranchDetail />)} />,

  <Route key="profile" path="profile" element={<Profile />} />,

  <Route key="reports" path="reports" element={priv('view_reports', <Reports />)} />,
  <Route key="reports-center" path="reports/center" element={priv('view_reports', <ReportsCenter />)} />,

  <Route key="ai" path="ai" element={priv('view_reports', <AIDashboard />)} />,
  <Route key="ai-insights" path="ai/insights" element={priv('view_reports', <AIInsights />)} />,
  <Route key="ai-sales" path="ai/sales" element={priv('view_reports', <SalesPrediction />)} />,
  <Route key="ai-sales-prediction" path="ai/sales-prediction" element={priv('view_reports', <SalesPrediction />)} />,
  <Route key="ai-sales-forecast" path="ai/sales-forecast" element={priv('view_reports', <SalesForecast />)} />,
  <Route key="ai-inventory" path="ai/inventory" element={priv('view_reports', <InventoryPrediction />)} />,
  <Route key="ai-inventory-forecast" path="ai/inventory-forecast" element={priv('view_reports', <InventoryForecast />)} />,
  <Route key="ai-customers" path="ai/customers" element={priv('view_reports', <CustomerInsights />)} />,
  <Route key="ai-recommendations" path="ai/recommendations" element={priv('view_reports', <Recommendations />)} />,
  <Route key="ai-chat" path="ai/chat" element={priv('view_reports', <AIChat />)} />,
];
import AuthSessionManager from '../components/auth/AuthSessionManager.jsx';
import DashboardLayout from '../components/layout/DashboardLayout.jsx';
import Login from '../pages/auth/Login.jsx';
import Logout from '../pages/auth/Logout.jsx';
import Register from '../pages/auth/Register.jsx';
import ForgotPassword from '../pages/auth/ForgotPassword.jsx';
import Verifecation from '../pages/auth/Verifecation.jsx';
import AccessDenied from '../pages/auth/AccessDenied.jsx';
import Dashboard from '../pages/dashboard/Dashboard.jsx';
import Sales from '../pages/sales/Sales.jsx';
import SaleDetail from '../pages/sales/SaleDetail.jsx';
import Products from '../pages/products/Products.jsx';
import ProductDetail from '../pages/products/ProductDetail.jsx';
import ProductCreate from '../pages/products/ProductCreate.jsx';
import ProductEdit from '../pages/products/ProductEdit.jsx';
import Inventory from '../pages/inventory/Inventory.jsx';
import InventoryDetail from '../pages/inventory/InventoryDetail.jsx';
import InventoryAdjust from '../pages/inventory/InventoryAdjust.jsx';
import Customers from '../pages/customers/Customers.jsx';
import CustomerDetail from '../pages/customers/CustomerDetail.jsx';
import CustomerCreate from '../pages/customers/CustomerCreate.jsx';
import CustomerEdit from '../pages/customers/CustomerEdit.jsx';
import Orders from '../pages/orders/Orders.jsx';
import OrderDetail from '../pages/orders/OrderDetail.jsx';
import OrderCreate from '../pages/orders/OrderCreate.jsx';
import Reports from '../pages/reports/Reports.jsx';
import ReportsCenter from '../pages/reports/ReportsCenter.jsx';
import AIDashboard from '../pages/ai/AIDashboard.jsx';
import AIInsights from '../pages/ai/AIInsights.jsx';
import SalesPrediction from '../pages/ai/SalesPrediction.jsx';
import SalesForecast from '../pages/ai/SalesForecast.jsx';
import InventoryForecast from '../pages/ai/InventoryForecast.jsx';
import InventoryPrediction from '../pages/ai/InventoryPrediction.jsx';
import CustomerInsights from '../pages/ai/CustomerInsights.jsx';
import Recommendations from '../pages/ai/Recommendations.jsx';
import AIChat from '../pages/ai/AIChat.jsx';

// Admin
import Users from '../pages/admin/Users.jsx';
import UsersCreate from '../pages/admin/UsersCreate.jsx';
import UsersEdit from '../pages/admin/UsersEdit.jsx';
import Roles from '../pages/admin/Roles.jsx';
import RolesCreate from '../pages/admin/RolesCreate.jsx';
import RolesEdit from '../pages/admin/RolesEdit.jsx';
import Settings from '../pages/admin/Settings.jsx';

// Catalog
import Categories from '../pages/categories/Categories.jsx';
import CategoryCreate from '../pages/categories/CategoryCreate.jsx';
import CategoryEdit from '../pages/categories/CategoryEdit.jsx';
import Brands from '../pages/brands/Brands.jsx';
import BrandCreate from '../pages/brands/BrandCreate.jsx';
import BrandEdit from '../pages/brands/BrandEdit.jsx';

// Procurement
import Suppliers from '../pages/suppliers/Suppliers.jsx';
import SupplierCreate from '../pages/suppliers/SupplierCreate.jsx';
import SupplierEdit from '../pages/suppliers/SupplierEdit.jsx';
import SupplierDetail from '../pages/suppliers/SupplierDetail.jsx';
import Purchases from '../pages/purchases/Purchases.jsx';
import PurchaseCreate from '../pages/purchases/PurchaseCreate.jsx';
import PurchaseDetail from '../pages/purchases/PurchaseDetail.jsx';
import PurchaseEdit from '../pages/purchases/PurchaseEdit.jsx';

// Finance
import Expenses from '../pages/expenses/Expenses.jsx';
import ExpenseCreate from '../pages/expenses/ExpenseCreate.jsx';
import ExpenseEdit from '../pages/expenses/ExpenseEdit.jsx';

// Branches
import Branches from '../pages/branches/Branches.jsx';
import BranchDetail from '../pages/branches/BranchDetail.jsx';
import BranchCreate from '../pages/branches/BranchCreate.jsx';
import BranchEdit from '../pages/branches/BranchEdit.jsx';

// Profile
import Profile from '../pages/Profile.jsx';

// Auth error pages
import NotFound from '../pages/auth/NotFound.jsx';
import ServerError from '../pages/auth/ServerError.jsx';
import SessionExpired from '../pages/auth/SessionExpired.jsx';
import ResetPassword from '../pages/auth/ResetPassword.jsx';

// Customer storefront
import CustomerLayout from '../components/layout/CustomerLayout.jsx';
import CustomerProtectedRoute from '../components/layout/CustomerProtectedRoute.jsx';
import { CartProvider } from '../context/CartContext.jsx';
import CustomerHome from '../pages/customer/Home.jsx';
import CustomerProducts from '../pages/customer/Products.jsx';
import CustomerProductDetail from '../pages/customer/ProductDetail.jsx';
import CustomerCart from '../pages/customer/Cart.jsx';
import CustomerCheckout from '../pages/customer/Checkout.jsx';
import CustomerOrders from '../pages/customer/Orders.jsx';
import CustomerOrderDetail from '../pages/customer/OrderDetail.jsx';
import CustomerProfile from '../pages/customer/Profile.jsx';
import CustomerLogin from '../pages/customer/Login.jsx';

// Manager & Staff workspaces
import ManagerDashboard from '../pages/manager/ManagerDashboard.jsx';
import StaffDashboard from '../pages/staff/StaffDashboard.jsx';
import StaffInventory from '../pages/staff/StaffInventory.jsx';
import POS from '../pages/staff/POS.jsx';

export default function AppRoutes() {
  return (
    <>
      <AuthSessionManager />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify" element={<Verifecation />} />
        <Route path="/logout" element={<Logout />} />
        <Route path="/access-denied" element={<AccessDenied />} />
        <Route path="/403" element={<AccessDenied />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/session-expired" element={<SessionExpired />} />
        <Route path="/404" element={<NotFound />} />
        <Route path="/500" element={<ServerError />} />

        <Route
          path="/"
          element={
            <ProtectedRoute roles={['super-admin', 'admin', 'manager', 'accountant', 'staff', 'cashier']}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route
            path="dashboard"
            element={
              <ProtectedRoute permissions={['view_reports']}>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          {buildModuleRoutes()}
        </Route>

        {/* Customer storefront (public browsing + customer-only account area) */}
        <Route
          path="/store"
          element={
            <CartProvider>
              <CustomerLayout />
            </CartProvider>
          }
        >
          <Route index element={<CustomerHome />} />
          <Route path="products" element={<CustomerProducts />} />
          <Route path="products/:sku" element={<CustomerProductDetail />} />
          <Route path="cart" element={<CustomerCart />} />
          <Route path="login" element={<CustomerLogin />} />
          <Route element={<CustomerProtectedRoute />}>
            <Route path="checkout" element={<CustomerCheckout />} />
            <Route path="orders" element={<CustomerOrders />} />
            <Route path="orders/:id" element={<CustomerOrderDetail />} />
            <Route path="profile" element={<CustomerProfile />} />
          </Route>
        </Route>

        {/* Manager workspace (same module routes under a manager-gated shell) */}
        <Route
          path="/manager"
          element={
            <ProtectedRoute roles={['manager', 'admin', 'super-admin', 'accountant']}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ManagerDashboard />} />
          {buildModuleRoutes()}
        </Route>

        {/* Staff workspace (same module routes under a staff/cashier-gated shell) */}
        <Route
          path="/staff"
          element={
            <ProtectedRoute roles={['staff', 'cashier', 'admin', 'super-admin']}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StaffDashboard />} />
          <Route path="pos" element={<ProtectedRoute permissions={['manage_sales']}><POS /></ProtectedRoute>} />
          <Route path="staff-inventory" element={<ProtectedRoute permissions={['view_inventory']}><StaffInventory /></ProtectedRoute>} />
          {buildModuleRoutes()}
        </Route>

        <Route path="staff-inventory" element={<Navigate to="/staff/staff-inventory" replace />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
