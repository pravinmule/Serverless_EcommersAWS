
terraform {
  backend "s3" {
    bucket       = "serverless-ecommerce-tfstate-453019403268"
    key          = "ecommerce/dev/terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}
