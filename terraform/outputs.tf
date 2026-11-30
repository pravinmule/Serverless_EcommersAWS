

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
