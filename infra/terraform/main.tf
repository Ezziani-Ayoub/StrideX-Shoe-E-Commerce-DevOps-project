# IaC-01 & IaC-02: Network, VM/Cluster node, and Storage via reusable modules (IaC-04)

module "network" {
  source           = "./modules/network"
  name_prefix      = "stridex-${var.environment}"
  vpc_cidr         = var.vpc_cidr
  subnet_cidr      = var.subnet_cidr
  allowed_ssh_cidr = var.allowed_ssh_cidr
}

module "storage" {
  source      = "./modules/storage"
  name_prefix = "stridex-${var.environment}"
}

module "compute" {
  source              = "./modules/compute"
  name_prefix         = "stridex-${var.environment}"
  subnet_id           = module.network.subnet_id
  security_group_id   = module.network.security_group_id
  instance_type       = var.instance_type
  ssh_public_key_path = var.ssh_public_key_path
  availability_zone   = module.network.availability_zone
  data_volume_id      = module.storage.ebs_volume_id
}

# Generate Ansible inventory automatically so recreate works in one command
resource "local_file" "ansible_inventory" {
  filename = "${path.module}/../ansible/inventory.ini"
  content  = <<-EOT
    [k8s_nodes]
    stridex-node ansible_host=${module.compute.public_ip} ansible_user=ubuntu ansible_ssh_private_key_file=~/.ssh/id_rsa
  EOT
}
