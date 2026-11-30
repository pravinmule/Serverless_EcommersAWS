
# Create HTTP API Gateway
resource "aws_apigatewayv2_api" "ecommerce" {
  name          = "${var.project-1}-api"
  protocol_type = "HTTP"

  cors_configuration {
    allow_origins = ["*"]

    allow_methods = [
      "GET",
      "POST",
      "OPTIONS"
    ]

    allow_headers = [
      "content-type",
      "authorization"
    ]

    max_age = 300
  }

  tags = {
    Project     = var.project-1
    Environment = "Dev"
  }
}

# Connect Lambda functions to API Gateway
resource "aws_apigatewayv2_integration" "lambda" {
  for_each = local.lambda_functions

  api_id = aws_apigatewayv2_api.ecommerce.id

  integration_type   = "AWS_PROXY"
  integration_method = "POST"

  integration_uri = aws_lambda_function.ecommerce[each.key].invoke_arn

  payload_format_version = "2.0"
}

# Define API routes
locals {
  api_routes = {
    "GET /products"      = "getProducts"
    "GET /products/{id}" = "getProduct"
    "POST /cart"         = "addToCart"
    "GET /cart"          = "getCart"
    "POST /orders"       = "createOrder"
  }
}

resource "aws_apigatewayv2_route" "routes" {
  for_each = local.api_routes

  api_id = aws_apigatewayv2_api.ecommerce.id

  route_key = each.key



  target = "integrations/${aws_apigatewayv2_integration.lambda[each.value].id}"

  authorization_type = contains(
    ["POST /cart", "GET /cart", "POST /orders"],
    each.key
  ) ? "JWT" : "NONE"

  authorizer_id = contains(
    ["POST /cart", "GET /cart", "POST /orders"],
    each.key
  ) ? aws_apigatewayv2_authorizer.cognito.id : null

}

# Allow API Gateway to invoke Lambda
resource "aws_lambda_permission" "api_gateway" {
  for_each = local.lambda_functions

  statement_id = "AllowAPIGateway-${each.key}"

  action = "lambda:InvokeFunction"

  function_name = aws_lambda_function.ecommerce[each.key].function_name

  principal = "apigateway.amazonaws.com"

  source_arn = "${aws_apigatewayv2_api.ecommerce.execution_arn}/*/*"
}

# Deploy API automatically
resource "aws_apigatewayv2_stage" "default" {
  api_id = aws_apigatewayv2_api.ecommerce.id

  name = "$default"

  auto_deploy = true

  tags = {
    Environment = "Dev"
  }
}
