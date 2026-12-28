terraform {
  required_version = ">= 1.7.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.80"
    }
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }

  # IaC-05: Remote state with locking (S3 + DynamoDB)
  backend "s3" {
    bucket         = "stridex-terraform-state"
    key            = "prod/terraform.tfstate"
    region         = "eu-west-1"
    dynamodb_table = "stridex-terraform-locks"
    encrypt        = true
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "stridex-shoe-store"
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}
