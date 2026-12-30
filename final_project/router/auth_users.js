const express = require('express');
const jwt = require('jsonwebtoken');
let books = require("./booksdb.js");
const regd_users = express.Router();

let users = [];

const JWT_SECRET = "fingerprint_customer";

const isValid = (username) => {
  if (!username || typeof username !== "string" || username.trim() === "") return false;
  return !users.some((user) => user.username === username);
};

const authenticatedUser = (username, password) => {
  return users.some((user) => user.username === username && user.password === password);
};

//only registered users can login
regd_users.post("/login", (req, res) => {
  const username = req.body.username;
  const password = req.body.password;
  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }
  if (!authenticatedUser(username, password)) {
    return res.status(208).json({ message: "Invalid Login. Check username and password" });
  }
  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: 60 * 60 });
  req.session.authorization = { accessToken: token, username };
  return res.status(200).json({ message: "User successfully logged in", token });
});

// Add or modify a book review
regd_users.put("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  const review = req.query.review || req.body.review;
  const username = req.user && req.user.username;
  if (!books[isbn]) {
    return res.status(404).json({ message: "Book not found" });
  }
  if (!review) {
    return res.status(400).json({ message: "Review is required" });
  }
  if (!username) {
    return res.status(403).json({ message: "User not authenticated" });
  }
  books[isbn].reviews[username] = review;
  return res.status(200).json({
    message: "Review added/modified for book with ISBN " + isbn,
    reviews: books[isbn].reviews
  });
});

// Delete a book review (only the logged in user's own review)
regd_users.delete("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  const username = req.user && req.user.username;
  if (!books[isbn]) {
    return res.status(404).json({ message: "Book not found" });
  }
  if (!username || !books[isbn].reviews[username]) {
    return res.status(404).json({ message: "No review found for this user" });
  }
  delete books[isbn].reviews[username];
  return res.status(200).json({
    message: "Review deleted for book with ISBN " + isbn,
    reviews: books[isbn].reviews
  });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
