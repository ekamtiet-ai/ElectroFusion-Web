// Only public project settings belong here. Leave both blank for an offline review.
const project = '';
const publishableKey = '';
const connected = Boolean(project && publishableKey);
const byId = id => document.getElementById(id);
let sessionToken;

async function request(path, body) {
  const response = await fetch(project + path, {
    method: 'POST', cache: 'no-store',
    headers: { apikey: publishableKey, 'Content-Type': 'application/json',
      ...(sessionToken ? {Authorization: 'Bearer ' + sessionToken} : {}) },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    if (response.status === 401) throw Error('Session expired. Reload and verify your email again.');
    if (response.status === 429) throw Error('Too many requests. Please wait and retry.');
    if (response.status === 403) throw Error('Access denied. Check your reviewer permissions.');
    if (response.status === 409) throw Error('This account already submitted a response.');
    throw Error('Request failed. Check your details and try again.');
  }
  return response.status === 204 ? null : response.json();
}
function authenticate(onVerified, createUser) {
  const email = byId('email');
  byId('auth').innerHTML = `
    <button type="button" id="otp">Send email code</button>
    <div hidden id="verifyBox"><input id="code" inputmode="numeric" autocomplete="one-time-code"
    placeholder="Email verification code" aria-label="Email verification code">
    <button type="button" id="verify">Verify email</button></div>
    <p role="status" id="authMessage"></p>`;
  const status = byId('authMessage');
  byId('otp').onclick = async function() {
    if (!email.reportValidity()) return;
    this.disabled = true;
    try {
      await request('/auth/v1/otp', {email:email.value,create_user:createUser});
      byId('verifyBox').hidden = false;
      status.textContent = 'Enter the code sent to your email.';
    } catch(e) { status.textContent = e.message; }
    finally { this.disabled = false; }
  };
  byId('verify').onclick = async function() {
    this.disabled = true;
    try {
      const result = await request('/auth/v1/verify',{
        email:email.value, token:byId('code').value.trim(),type:'email'
      });
      sessionToken = result.access_token;
      email.value = result.user.email;
      email.readOnly = true;
      byId('auth').textContent = 'Email verified';
      await onVerified();
    } catch(e) { byId('error').textContent = e.message; }
    finally { this.disabled = false; }
  };
}
