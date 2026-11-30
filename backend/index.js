
const {
  DynamoDBClient
} = require("@aws-sdk/client-dynamodb");

const {
  DynamoDBDocumentClient,
  ScanCommand,
  GetCommand,
  UpdateCommand,
  QueryCommand,
  TransactWriteCommand
} = require("@aws-sdk/lib-dynamodb");

const { randomUUID } = require("crypto");

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

const PRODUCTS = process.env.PRODUCTS_TABLE;
const CART = process.env.CART_TABLE;
const ORDERS = process.env.ORDERS_TABLE;

// Extract authenticated customer ID.
// Cognito authorization will be configured in Step 7.
function getCustomerId(event) {
  const claims = event.requestContext?.authorizer?.jwt?.claims;
  const customerId = claims?.sub;

  if (!customerId) {
    throw new Error("Unauthorized");
  }

  return customerId;
}

function response(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  };
}

// 1. GET ALL PRODUCTS
exports.getProducts = async () => {
  try {
    const result = await db.send(
      new ScanCommand({
        TableName: PRODUCTS,
        Limit: 50
      })
    );

    return response(200, {
      products: result.Items || []
    });

  } catch (error) {
    console.error("getProducts:", error);
    return response(500, {
      message: "Unable to retrieve products"
    });
  }
};

// 2. GET SINGLE PRODUCT
exports.getProduct = async (event) => {
  try {
    const productId = event.pathParameters?.id;

    if (!productId) {
      return response(400, {
        message: "Product ID required"
      });
    }

    const result = await db.send(
      new GetCommand({
        TableName: PRODUCTS,
        Key: { productId }
      })
    );

    if (!result.Item) {
      return response(404, {
        message: "Product not found"
      });
    }

    return response(200, result.Item);

  } catch (error) {
    console.error("getProduct:", error);
    return response(500, {
      message: "Unable to retrieve product"
    });
  }
};

// 3. ADD PRODUCT TO CART
exports.addToCart = async (event) => {
  try {
    const customerId = getCustomerId(event);
    const body = JSON.parse(event.body || "{}");

    const productId = body.productId;
    const quantity = Number(body.quantity);

    if (
      typeof productId !== "string" ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      quantity > 10
    ) {
      return response(400, {
        message: "Valid product ID and quantity (1-10) required"
      });
    }

    const product = await db.send(
      new GetCommand({
        TableName: PRODUCTS,
        Key: { productId }
      })
    );

    if (!product.Item || product.Item.stock < quantity) {
      return response(400, {
        message: "Product unavailable or insufficient stock"
      });
    }

    await db.send(
      new UpdateCommand({
        TableName: CART,
        Key: {
          customerId,
          productId
        },
        UpdateExpression:
          "ADD #quantity :quantity",
        ExpressionAttributeNames: {
          "#quantity": "quantity"
        },
        ExpressionAttributeValues: {
          ":quantity": quantity
        }
      })
    );

    return response(200, {
      message: "Product added to cart"
    });

  } catch (error) {
    console.error("addToCart:", error);

    return response(
      error.message === "Unauthorized" ? 401 : 500,
      { message: error.message === "Unauthorized"
          ? "Please log in"
          : "Unable to update cart" }
    );
  }
};

// 4. GET CUSTOMER CART
exports.getCart = async (event) => {
  try {
    const customerId = getCustomerId(event);

    const cart = await db.send(
      new QueryCommand({
        TableName: CART,
        KeyConditionExpression: "customerId = :customerId",
        ExpressionAttributeValues: {
          ":customerId": customerId
        }
      })
    );

    const items = await Promise.all(
      (cart.Items || []).map(async (item) => {
        const product = await db.send(
          new GetCommand({
            TableName: PRODUCTS,
            Key: {
              productId: item.productId
            }
          })
        );

        if (!product.Item) return null;

        return {
          productId: item.productId,
          name: product.Item.name,
          price: product.Item.price,
          quantity: item.quantity,
          subtotal: product.Item.price * item.quantity
        };
      })
    );

    const validItems = items.filter(Boolean);

    return response(200, {
      items: validItems,
      total: validItems.reduce(
        (sum, item) => sum + item.subtotal,
        0
      )
    });

  } catch (error) {
    console.error("getCart:", error);

    return response(
      error.message === "Unauthorized" ? 401 : 500,
      { message: "Unable to retrieve cart" }
    );
  }
};

// 5. CREATE ORDER WITH SIMULATED PAYMENT
exports.createOrder = async (event) => {
  try {
    const customerId = getCustomerId(event);

    const cart = await db.send(
      new QueryCommand({
        TableName: CART,
        KeyConditionExpression: "customerId = :customerId",
        ExpressionAttributeValues: {
          ":customerId": customerId
        }
      })
    );

    if (!cart.Items || cart.Items.length === 0) {
      return response(400, {
        message: "Shopping cart is empty"
      });
    }

    const orderId = randomUUID();
    const orderItems = [];
    const transactions = [];

    let total = 0;

    for (const item of cart.Items) {
      const product = await db.send(
        new GetCommand({
          TableName: PRODUCTS,
          Key: {
            productId: item.productId
          }
        })
      );

      if (
        !product.Item ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 ||
        product.Item.stock < item.quantity
      ) {
        return response(400, {
          message: "Product unavailable or insufficient stock"
        });
      }

      const subtotal = product.Item.price * item.quantity;

      if (!Number.isFinite(subtotal) || subtotal <= 0) {
        return response(400, {
          message: "Invalid product price"
        });
      }

      total += subtotal;

      orderItems.push({
        productId: item.productId,
        name: product.Item.name,
        price: product.Item.price,
        quantity: item.quantity
      });

      transactions.push({
        Update: {
          TableName: PRODUCTS,
          Key: { productId: item.productId },
          UpdateExpression: "SET stock = stock - :qty",
          ConditionExpression: "stock >= :qty",
          ExpressionAttributeValues: {
            ":qty": item.quantity
          }
        }
      });

      transactions.push({
        Delete: {
          TableName: CART,
          Key: {
            customerId,
            productId: item.productId
          }
        }
      });
    }

    if (transactions.length + 1 > 100) {
      return response(400, {
        message: "Cart contains too many items"
      });
    }

    transactions.push({
      Put: {
        TableName: ORDERS,
        Item: {
          customerId,
          orderId,
          items: orderItems,
          total,
          status: "PLACED",
          paymentStatus: "TEST_SUCCESS",
          createdAt: new Date().toISOString()
        },
        ConditionExpression:
          "attribute_not_exists(orderId)"
      }
    });

    await db.send(
      new TransactWriteCommand({
        TransactItems: transactions
      })
    );

    return response(201, {
      message: "Test payment successful",
      orderId,
      total,
      paymentStatus: "TEST_SUCCESS",
      orderStatus: "PLACED"
    });

  } catch (error) {
    console.error("createOrder:", error);

    return response(
      error.message === "Unauthorized" ? 401 : 500,
      { message: "Unable to create order" }
    );
  }
};
