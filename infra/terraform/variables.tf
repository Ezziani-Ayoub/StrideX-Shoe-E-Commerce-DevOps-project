variable "location" {
  description = "Azure region for provisioning"
  type        = string
  default     = "spaincentral"
}

variable "environment" {
  description = "Deployment environment name"
  type        = string
  default     = "prod"
}

variable "vnet_cidr" {
  description = "CIDR block for the Virtual Network"
  type        = string
  default     = "10.0.0.0/16"
}

variable "subnet_cidr" {
  description = "CIDR block for the public subnet"
  type        = string
  default     = "10.0.1.0/24"
}

variable "vm_size" {
  description = "Azure VM size (Standard_D2s_v4 = 2 vCPU / 8 GB RAM, fits K3s + monitoring)"
  type        = string
  default     = "Standard_D2s_v4"
}

variable "admin_username" {
  description = "Linux SSH admin username"
  type        = string
  default     = "azureuser"
}

variable "ssh_public_key_path" {
  description = "Path to SSH public key for Ansible access"
  type        = string
  default     = "~/.ssh/id_rsa.pub"
}

variable "allowed_ssh_cidr" {
  description = "IP CIDR allowed to SSH and reach K8s API (restrict to YOUR_IP/32)"
  type        = string
  default     = "0.0.0.0/0"
}
