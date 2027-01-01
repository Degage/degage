### Technical

- Security: the Documenso and Resend webhooks now reject every call when `DOCUMENSO_WEBHOOK_SECRET` or `RESEND_WEBHOOK_SECRET` is not set, instead of accepting it unverified. **Operator action:** set both secrets in every environment (and in Documenso and Resend) before deploying, or signed contracts and support e-mails stop coming in.
