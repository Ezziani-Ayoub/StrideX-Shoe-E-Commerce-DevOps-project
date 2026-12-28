variable "name_prefix" { type = string }

data "aws_availability_zones" "available" {
  state = "available"
}

resource "aws_ebs_volume" "data" {
  availability_zone = data.aws_availability_zones.available.names[0]
  size              = 20
  type              = "gp3"
  encrypted         = true
  tags              = { Name = "${var.name_prefix}-data-volume" }
}

resource "aws_s3_bucket" "backups" {
  bucket_prefix = "${var.name_prefix}-backups-"
  force_destroy = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "backups" {
  bucket = aws_s3_bucket.backups.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "backups" {
  bucket                  = aws_s3_bucket.backups.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

output "ebs_volume_id" { value = aws_ebs_volume.data.id }
output "bucket_name" { value = aws_s3_bucket.backups.bucket }
