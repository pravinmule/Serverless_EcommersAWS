
const API_BASE_URL =
  "https://4x6xlclu0j.execute-api.ap-south-1.amazonaws.com";

const COGNITO_CLIENT_ID = "PASTE_YOUR_COGNITO_CLIENT_ID";
const COGNITO_REGION = "ap-south-1";

function getToken() {
  return localStorage.getItem("idToken");
}

export async function apiRequest(path, method = "GET", body = null) {
  const headers = {
    "Content-Type": "application/json"
  };

  const token = getToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "API request failed");
  }

  return result;
}

async function loadProducts() {
  try {
    const result = await apiRequest("/products");
    console.log("Products:", result);
    return result.products || [];
  } catch (error) {
    console.error(error);
    alert(error.message);
    return [];
  }
}

async function addToCart(productId, quantity = 1) {
  return apiRequest("/cart", "POST", {
    productId,
    quantity
  });
}

async function loadCart() {
  return apiRequest("/cart");
}

async function placeOrder() {
  return apiRequest("/orders", "POST", {});
}

function logout() {
  localStorage.removeItem("idToken");
  localStorage.removeItem("accessToken");
  window.location.href = "login.html";
}
