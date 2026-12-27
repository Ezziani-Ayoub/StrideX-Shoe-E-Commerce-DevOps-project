output "vpc_id" {
  description = "Created VPC ID"
  value       = module.network.vpc_id
}

output "server_public_ip" {
  description = "Public IP of the Kubernetes node"
  value       = module.compute.public_ip
}

output "ssh_command" {
  description = "Quick SSH command"
  value       = "ssh ubuntu@${module.compute.public_ip}"
}

output "backup_bucket" {
  description = "S3 bucket provisioned for backups/artifacts"
  value       = module.storage.bucket_name
}
