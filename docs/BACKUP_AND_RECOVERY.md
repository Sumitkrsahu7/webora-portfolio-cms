# Database Backup & Disaster Recovery Runbook (VELANTURE CMS)

## 1. Automated & Manual SQL Server Backups
- **Hosting Provider (MonsterASP.NET / Managed SQL Server):**
  1. Enable daily automated `.bak` snapshots in your database control panel.
  2. Export a weekly off-site `.bacpac` or `.bak` copy to encrypted object storage (never commit backups or connection strings to Git).
- **Self-Hosted / Docker SQL Server:**
  ```sql
  BACKUP DATABASE PortfolioCMS
  TO DISK = '/var/opt/mssql/backup/PortfolioCMS_full.bak'
  WITH FORMAT, COMPRESSION, CHECKSUM, STATS = 10;
  ```

## 2. Backup Verification (Restore Drill)
A backup is **not** considered valid until a restore is tested:
1. Restore the latest `.bak` / `.bacpac` into a temporary staging database (`PortfolioCMS_Verify`).
2. Run `RESTORE VERIFYONLY FROM DISK = '...' WITH CHECKSUM;`.
3. Point a staging backend instance at `PortfolioCMS_Verify` and verify `/actuator/health/readiness` returns `UP` and `flyway_schema_history` matches the expected version (`V22`).

## 3. Flyway Migration Safety Rules
- **Never edit** an already-applied `V*__*.sql` migration file (checksum validation will fail on startup).
- Always create a new forward-only migration (`V23__...sql`) using explicit `dbo.` schema qualification.
- If a migration fails mid-run on SQL Server, inspect `dbo.flyway_schema_history` (`WHERE success = 0`) before re-running.

## 4. Media & Secret Recovery
- **Images/PDFs:** Stored in Cloudinary (`APP_UPLOAD_PROVIDER=cloudinary`). Keep Cloudinary account 2FA enabled and rotate API secrets immediately if compromised.
- **JWT Signing Key:** Rotating `JWT_SECRET` invalidates all active admin sessions cleanly; admins simply re-authenticate.
