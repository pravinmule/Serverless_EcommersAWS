

output "aws_account_id" {
  description = "Connected AWS account ID"
  value       = data.aws_caller_identity.current.account_id
}

output "aws_region" {
  description = "Selected AWS region"
  value       = data.aws_region.current.region
}

output "project_name" {
  value = var.project-1
}



output "products_table" {
  value = aws_dynamodb_table.products.name
}

output "customers_table" {
  value = aws_dynamodb_table.customers.name
}

output "cart_table" {
  value = aws_dynamodb_table.cart.name
}

output "orders_table" {
  value = aws_dynamodb_table.orders.name
}


output "lambda_function_names" {
  value = {
    for name, function in aws_lambda_function.ecommerce :
    name => function.function_name
  }
}

output "lambda_function_arns" {
  value = {
    for name, function in aws_lambda_function.ecommerce :
    name => function.arn
  }
}


output "api_gateway_url" {
  description = "Ecommerce API Gateway URL"
  value       = aws_apigatewayv2_api.ecommerce.api_endpoint
}


output "cognito_user_pool_id" {
  value = aws_cognito_user_pool.ecommerce.id
}

output "cognito_client_id" {
  value = aws_cognito_user_pool_client.ecommerce.id
}

output "frontend_website_url" {
  value = aws_s3_bucket_website_configuration.frontend.website_endpoint
}
