
# Package the complete Node.js backend
data "archive_file" "backend" {
  type        = "zip"
  source_dir  = "${path.module}/../backend"
  output_path = "${path.module}/backend.zip"
}

locals {
  lambda_functions = {
    getProducts = {
      handler = "index.getProducts"
    }

    getProduct = {
      handler = "index.getProduct"
    }

    addToCart = {
      handler = "index.addToCart"
    }

    getCart = {
      handler = "index.getCart"
    }

    createOrder = {
      handler = "index.createOrder"
    }
  }
}

resource "aws_lambda_function" "ecommerce" {
  for_each = local.lambda_functions

  function_name = "${var.project-1}-${each.key}"

  role = aws_iam_role.lambda_role.arn

  runtime = "nodejs22.x"

  handler = each.value.handler

  filename = data.archive_file.backend.output_path

  source_code_hash = data.archive_file.backend.output_base64sha256

  memory_size = 128
  timeout     = 10

  environment {
    variables = {
      PRODUCTS_TABLE  = aws_dynamodb_table.products.name
      CUSTOMERS_TABLE = aws_dynamodb_table.customers.name
      CART_TABLE      = aws_dynamodb_table.cart.name
      ORDERS_TABLE    = aws_dynamodb_table.orders.name
    }
  }

  depends_on = [
    aws_iam_role_policy_attachment.lambda_logs,
    aws_iam_role_policy.dynamodb_access
  ]

  tags = {
    Project     = var.project-1
    Environment = "Dev"
  }
}
