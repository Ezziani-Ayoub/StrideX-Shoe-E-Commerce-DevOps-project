# IaC-01 & IaC-02: Network, VM/Cluster node, and Storage via reusable Azure modules (IaC-04)

locals {
  name_prefix = "stridex-${var.environment}"
  tags = {
    Project     = "stridex-shoe-store"
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

resource "azurerm_resource_group" "main" {
  name     = "rg-${local.name_prefix}"
  location = var.location
  tags     = local.tags
}

module "network" {
  source               = "./modules/network"
  name_prefix          = local.name_prefix
  location             = azurerm_resource_group.main.location
  resource_group_name  = azurerm_resource_group.main.name
  vnet_cidr            = var.vnet_cidr
  subnet_cidr          = var.subnet_cidr
  allowed_ssh_cidr     = var.allowed_ssh_cidr
  allowed_k8s_api_cidr = coalesce(var.allowed_k8s_api_cidr, var.allowed_ssh_cidr)
  tags                 = local.tags
}

module "storage" {
  source              = "./modules/storage"
  name_prefix         = local.name_prefix
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  tags                = local.tags
}

module "compute" {
  source              = "./modules/compute"
  name_prefix         = local.name_prefix
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  nic_id              = module.network.nic_id
  vm_size             = var.vm_size
  admin_username      = var.admin_username
  ssh_public_key_path = var.ssh_public_key_path
  data_disk_id        = module.storage.data_disk_id
  tags                = local.tags
}

# Generate Ansible inventory automatically so recreate works in one command
resource "local_file" "ansible_inventory" {
  filename = "${path.module}/../ansible/inventory.ini"
  content  = <<-EOT
    [k8s_nodes]
    stridex-node ansible_host=${module.network.public_ip} ansible_user=${var.admin_username} ansible_ssh_private_key_file=~/.ssh/id_rsa
  EOT
}
