output "resource_group_name" {
  description = "Created Azure Resource Group"
  value       = azurerm_resource_group.main.name
}

output "server_public_ip" {
  description = "Public IP of the Kubernetes node"
  value       = module.network.public_ip
}

output "ssh_command" {
  description = "Quick SSH command"
  value       = "ssh ${var.admin_username}@${module.network.public_ip}"
}

output "backup_storage_account" {
  description = "Azure Storage Account provisioned for backups"
  value       = module.storage.storage_account_name
}
