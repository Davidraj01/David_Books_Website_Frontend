import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import BookPage from './pages/BookPage.jsx';
import About from './pages/About.jsx';
import NotFound from './pages/NotFound.jsx';
import Checkout from './pages/Checkout.jsx';
import Order from './pages/Order.jsx';
import MyOrders from './pages/MyOrders.jsx';
import Read from './pages/Read.jsx';
import HowToRead from './pages/HowToRead.jsx';
import PolicyPage from './pages/PolicyPage.jsx';
import Faq from './pages/Faq.jsx';
import Blog from './pages/Blog.jsx';
import BlogPost from './pages/BlogPost.jsx';
import Posts from './admin/Posts.jsx';
import PostForm from './admin/PostForm.jsx';
import Pages from './admin/Pages.jsx';
import Orders from './admin/Orders.jsx';
import Payments from './admin/Payments.jsx';
import AdminLayout from './admin/AdminLayout.jsx';
import Login from './admin/Login.jsx';
import Books from './admin/Books.jsx';
import BookForm from './admin/BookForm.jsx';
import AuthorForm from './admin/AuthorForm.jsx';
import SeoSettings from './admin/SeoSettings.jsx';
import Messages from './admin/Messages.jsx';
import Account from './admin/Account.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/faq" element={<Faq />} />
        <Route path="/how-to-read" element={<HowToRead />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/books/:slug" element={<BookPage />} />
        <Route path="/checkout/:slug" element={<Checkout />} />
        <Route path="/order/:id" element={<Order />} />
        <Route path="/my-orders" element={<MyOrders />} />
        <Route path="/page/:slug" element={<PolicyPage />} />
      </Route>
      <Route path="/read/:token" element={<Read />} />
      <Route path="/admin/login" element={<Login />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="books" replace />} />
        <Route path="books" element={<Books />} />
        <Route path="books/new" element={<BookForm />} />
        <Route path="books/:id" element={<BookForm />} />
        <Route path="posts" element={<Posts />} />
        <Route path="posts/new" element={<PostForm />} />
        <Route path="posts/:id" element={<PostForm />} />
        <Route path="orders" element={<Orders />} />
        <Route path="payments" element={<Payments />} />
        <Route path="pages" element={<Pages />} />
        <Route path="author" element={<AuthorForm />} />
        <Route path="seo" element={<SeoSettings />} />
        <Route path="messages" element={<Messages />} />
        <Route path="account" element={<Account />} />
      </Route>
      <Route path="*" element={<Layout />}>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
