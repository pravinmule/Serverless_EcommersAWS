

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
