
# Products table
resource "aws_dynamodb_table" "products" {
  name         = "${var.project-1}-products"
  billing_mode = "PROVISIONED"

  read_capacity  = 1
  write_capacity = 1

  hash_key = "productId"

  attribute {
    name = "productId"
    type = "S"
  }

  tags = {
    Name        = "Products"
    Environment = "Dev"
  }
}

# Customers table
resource "aws_dynamodb_table" "customers" {
  name         = "${var.project-1}-customers"
  billing_mode = "PROVISIONED"

  read_capacity  = 1
  write_capacity = 1

  hash_key = "customerId"

  attribute {
    name = "customerId"
    type = "S"
  }

  tags = {
    Name        = "Customers"
    Environment = "Dev"
  }
}

# Shopping cart table
resource "aws_dynamodb_table" "cart" {
  name         = "${var.project-1}-cart"
  billing_mode = "PROVISIONED"

  read_capacity  = 1
  write_capacity = 1

  hash_key  = "customerId"
  range_key = "productId"

  attribute {
    name = "customerId"
    type = "S"
  }

  attribute {
    name = "productId"
    type = "S"
  }

  tags = {
    Name        = "Shopping-Cart"
    Environment = "Dev"
  }
}

# Orders table
resource "aws_dynamodb_table" "orders" {
  name         = "${var.project-1}-orders"
  billing_mode = "PROVISIONED"

  read_capacity  = 1
  write_capacity = 1

  hash_key  = "customerId"
  range_key = "orderId"

  attribute {
    name = "customerId"
    type = "S"
  }

  attribute {
    name = "orderId"
    type = "S"
  }

  tags = {
    Name        = "Orders"
    Environment = "Dev"
  }
}
