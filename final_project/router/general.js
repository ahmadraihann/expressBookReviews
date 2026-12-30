const express = require('express');
const axios = require('axios');
let books = require("./booksdb.js");
let isValid = require("./auth_users.js").isValid;
let users = require("./auth_users.js").users;
const public_users = express.Router();

const PORT = process.env.PORT || 5000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

// Register a new user
public_users.post("/register", (req, res) => {
  const username = req.body.username;
  const password = req.body.password;
  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }
  if (!isValid(username)) {
    return res.status(400).json({ message: "Username already exists or is invalid" });
  }
  users.push({ username, password });
  return res.status(200).json({ message: "User successfully registered. Now you can login" });
});

// Internal data endpoints used by the axios-based async helpers
public_users.get("/internal/books", (req, res) => {
  return res.status(200).json(books);
});

public_users.get("/internal/isbn/:isbn", (req, res) => {
  const book = books[req.params.isbn];
  if (!book) return res.status(404).json({ message: "Book not found" });
  return res.status(200).json(book);
});

public_users.get("/internal/author/:author", (req, res) => {
  const author = req.params.author.toLowerCase();
  const result = {};
  for (const isbn in books) {
    if (books[isbn].author.toLowerCase() === author) result[isbn] = books[isbn];
  }
  return res.status(200).json(result);
});

public_users.get("/internal/title/:title", (req, res) => {
  const title = req.params.title.toLowerCase();
  const result = {};
  for (const isbn in books) {
    if (books[isbn].title.toLowerCase() === title) result[isbn] = books[isbn];
  }
  return res.status(200).json(result);
});

// Get the book list available in the shop (async/await + Axios)
public_users.get('/', async function (req, res) {
  try {
    const response = await axios.get(`${BASE_URL}/internal/books`);
    return res.status(200).json(response.data);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// Get book details based on ISBN (async/await + Axios)
public_users.get('/isbn/:isbn', async function (req, res) {
  try {
    const response = await axios.get(`${BASE_URL}/internal/isbn/${req.params.isbn}`);
    return res.status(200).json(response.data);
  } catch (err) {
    if (err.response && err.response.status === 404) {
      return res.status(404).json(err.response.data);
    }
    return res.status(500).json({ message: err.message });
  }
});

// Get book details based on author (Promise + Axios)
public_users.get('/author/:author', function (req, res) {
  return axios.get(`${BASE_URL}/internal/author/${encodeURIComponent(req.params.author)}`)
    .then((response) => res.status(200).json(response.data))
    .catch((err) => res.status(500).json({ message: err.message }));
});

// Get all books based on title (Promise + Axios)
public_users.get('/title/:title', function (req, res) {
  return axios.get(`${BASE_URL}/internal/title/${encodeURIComponent(req.params.title)}`)
    .then((response) => res.status(200).json(response.data))
    .catch((err) => res.status(500).json({ message: err.message }));
});

// Get book review
public_users.get('/review/:isbn', function (req, res) {
  const book = books[req.params.isbn];
  if (!book) return res.status(404).json({ message: "Book not found" });
  return res.status(200).json(book.reviews);
});

// Async/await functions using Axios to retrieve books
async function getAllBooks() {
  const response = await axios.get(`${BASE_URL}/internal/books`);
  return response.data;
}

async function getBookByISBN(isbn) {
  const response = await axios.get(`${BASE_URL}/internal/isbn/${isbn}`);
  return response.data;
}

async function getBooksByAuthor(author) {
  const response = await axios.get(`${BASE_URL}/internal/author/${encodeURIComponent(author)}`);
  return response.data;
}

async function getBooksByTitle(title) {
  const response = await axios.get(`${BASE_URL}/internal/title/${encodeURIComponent(title)}`);
  return response.data;
}

module.exports.general = public_users;
module.exports.getAllBooks = getAllBooks;
module.exports.getBookByISBN = getBookByISBN;
module.exports.getBooksByAuthor = getBooksByAuthor;
module.exports.getBooksByTitle = getBooksByTitle;
