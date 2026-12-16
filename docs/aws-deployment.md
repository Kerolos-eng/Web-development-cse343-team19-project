# AWS Deployment Guide (S3 + CloudFront + EC2)

## 1. Expected Cost & AWS Free Tier Limits

| Service | Free Tier (First 12 Months / Always Free) | Expected Monthly Cost (Student Project Traffic) |
| --- | --- | --- |
| **Amazon S3** | 5 GB Standard storage, 20,000 GETs, 2,000 PUTs/mo (12 mo) | **\$0.00** (client build is < 5 MB) |
| **Amazon CloudFront** | 1 TB data transfer out, 10M HTTP/HTTPS requests/mo (Always Free) | **\$0.00** |
| **Amazon EC2 (`t2.micro` or `t3.micro`)** | 750 hours/month of `t2.micro`/`t3.micro` Linux + 30 GB EBS (12 mo) | **\$0.00** (within 12-month Free Tier; ~\$8–\$10/mo after Free Tier expires) |
| **MongoDB Atlas (M0)** | 512 MB shared cluster (Always Free) | **\$0.00** |
| **Anthropic Claude API** | Pay-as-you-go (no AWS fee) | **< \$1.00** with post caching + per-user rate limiting |

*Tip:* Set an **AWS Billing Alarm** (CloudWatch -> Billing -> Create alarm for **\$5 USD**) before launching resources.

---

## 2. Step-by-Step AWS Console Setup

### Step 1: S3 Bucket for the React Client
1. Open **AWS Console -> S3 -> Create bucket**.
2. Name it uniquely (e.g. `threadline-client-prod`), choose your closest region (e.g. `eu-west-1` or `us-east-1`), keep **Block all public access** enabled (CloudFront will read it via Origin Access Control).
3. Click **Create bucket**.

### Step 2: CloudFront Distribution (HTTPS + SPA Routing)
1. Open **CloudFront -> Create distribution**.
2. **Origin domain**: select your S3 bucket.
3. **Origin access**: select **Origin access control settings (recommended)** -> **Create new OAC**, then copy the bucket policy CloudFront generates and paste it into **S3 -> Permissions -> Bucket policy**.
4. **Viewer protocol policy**: **Redirect HTTP to HTTPS**.
5. **Default root object**: `index.html`.
6. Create the distribution and copy its **Distribution ID** and **Domain name** (`https://dxxxxx.cloudfront.net`).
7. Go to the distribution's **Error pages** tab -> **Create custom error response** for both `403` and `404` -> **Customize error response: Yes**, **Response page path**: `/index.html`, **HTTP Response Code**: `200` (so React Router URLs like `/posts/demo` work on refresh).

### Step 3: EC2 Instance for Express API + Socket.IO
1. Open **EC2 -> Instances -> Launch instance**.
2. Name: `threadline-api`, AMI: **Ubuntu Server 24.04 LTS**, Instance type: `t2.micro` (or `t3.micro` if `t2.micro` is unavailable in your region).
3. **Key pair**: Create a new `.pem` key pair and store it safely (never commit to Git).
4. **Network / Security Group**: Allow inbound **SSH (22)** from *My IP*, **HTTP (80)** from `0.0.0.0/0`, and **HTTPS (443)** from `0.0.0.0/0`.
5. Launch the instance and note its **Public IPv4 address**.

### Step 4: Configure Node.js, PM2, Nginx, and HTTPS on EC2
SSH into your EC2 instance (`ssh -i key.pem ubuntu@<EC2_IP>`) and run:
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs nginx certbot python3-certbot-nginx git
sudo npm install -g pm2

git clone https://github.com/saharty7/Web-development-cse343-team19-project.git ~/app
cd ~/app/server && npm ci --omit=dev
```
Create `~/app/server/.env` (never commit this file):
```env
NODE_ENV=production
PORT=5000
MONGO_URI=<your-mongodb-atlas-uri>
JWT_SECRET=<at-least-16-char-random-secret>
JWT_EXPIRES_IN=7d
CLIENT_URL=https://<your-cloudfront-domain>
AI_API_KEY=<your-anthropic-key>
AI_MODEL=claude-haiku-5-5
AI_TIMEOUT_MS=15000
```
Start the server with PM2:
```bash
pm2 start server.js --name threadline-api
pm2 save
pm2 startup
```
Configure `/etc/nginx/sites-available/threadline-api` to proxy both `/api` and `/socket.io/` (WebSockets) to `127.0.0.1:5000`:
```nginx
server {
    listen 80;
    server_name <your-api-domain>;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
Enable the site and issue an HTTPS certificate:
```bash
sudo ln -s /etc/nginx/sites-available/threadline-api /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d <your-api-domain>
```

### Step 5: MongoDB Atlas Network Access
1. In **MongoDB Atlas -> Network Access**, add your EC2 instance's **Public IPv4** (so only your EC2 API server can connect to Atlas).

### Step 6: GitHub Repository Secrets
In **GitHub -> Settings -> Secrets and variables -> Actions**, add:
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`
- `S3_BUCKET_NAME`, `CLOUDFRONT_DISTRIBUTION_ID`
- `VITE_API_URL` (`https://<your-api-domain>/api`)
- `VITE_SOCKET_URL` (`https://<your-api-domain>`)
- `EC2_HOST`, `EC2_USER` (`ubuntu`), `EC2_SSH_KEY` (contents of your `.pem` file)
