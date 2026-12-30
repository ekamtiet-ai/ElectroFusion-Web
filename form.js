const form = byId('registration');
const updateEmail = () => byId('address').textContent = byId('email').value || 'my email';
byId('email').oninput = updateEmail;
if (connected) {
  byId('notice').textContent = 'Private review · Verified test responses and images are saved for approved reviewers. Use dummy data only. Do not pay.';
  authenticate(updateEmail, true);
} else {
  byId('notice').textContent = 'Offline preview · Use sample details only. Nothing is sent or saved. Do not pay.';
}
function field(id, title, required, type='text') {
  const section = document.createElement('section');
  section.innerHTML = `<label for="${id}">${title}${required?' <em>*</em>':''}</label>
    <input type="${type}" id="${id}" maxlength="${type==='email'?254:100}"
    placeholder="Your answer" ${required?'required':''}>`;
  byId('questions').append(section);
  return byId(id);
}
field('team','Team Name',true);
const groups = [];
for (let n=1;n<=5;n++) {
  const fields = ['Name','Email id','Roll no'].map((key,i)=>
    field('member'+n+'_'+i,'Member '+n+' '+key,n<=3,i===1?'email':'text'));
  groups.push(fields);
}
let previewURL;
function clearPreview(){
  if(previewURL) URL.revokeObjectURL(previewURL);
  byId('thumb').hidden=true;
  byId('thumb').removeAttribute('src');
}
const proof = byId('proof');
proof.onchange = () => {
  clearPreview();
  const file = proof.files[0];
  proof.setCustomValidity('');
  if (!file) return;
  if (file.size>10485760 || !['image/jpeg','image/png','image/webp'].includes(file.type)) {
    proof.setCustomValidity('Choose a JPEG, PNG or WebP image up to 10 MB.');
    proof.reportValidity();
    return;
  }
  previewURL = URL.createObjectURL(file);
  byId('thumb').src=previewURL;
  byId('thumb').hidden=false;
};
form.onreset = event => {
  event.preventDefault();
  if (confirm('Clear all answers and the attached screenshot?')) location.reload();
};
function readImage(file) {
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(Error('Could not read this image.'));
    reader.readAsDataURL(file);
  });
}
form.onsubmit = async event => {
  event.preventDefault();
  byId('error').textContent='';
  if(connected && !sessionToken) {
    byId('authMessage').textContent='Verify your email before submitting.';
    byId('otp').focus();
    return;
  }
  const members=[];
  for(const fields of groups){
    const [name,email,roll] = fields.map(f=>f.value.trim());
    if (!fields[0].required && !name && !email && !roll) continue;
    const missing=fields.find(f=>!f.value.trim());
    if(missing){
      missing.setCustomValidity('Please complete this member’s details or clear the optional entry.');
      missing.reportValidity();
      missing.setCustomValidity('');
      return;
    }
    members.push({name,email,roll});
  }
  for(const id of ['team','txn','domain']){
    const field=byId(id);
    if(!field.value.trim()){
      field.setCustomValidity('Enter an answer.');
      field.reportValidity();
      field.setCustomValidity('');
      return;
    }
  }
  const file=proof.files[0];
  byId('send').disabled=true;
  try{
    try {await byId('thumb').decode()} catch {throw Error('This image cannot be opened. Choose another file.')}
    if (connected) {
      await request('/rest/v1/rpc/submit_bootcamp',{
        team:byId('team').value.trim(), members, txn:byId('txn').value.trim(),
        domain:byId('domain').value.trim(), mime:file.type, image:await readImage(file)
      });
    }
    clearPreview();
    form.hidden=true;
    byId('result').textContent=connected?'Test response saved':'Preview complete';
    byId('message').textContent=connected?'Approved reviewers can view your test response. No payment or registration was processed.':'Your answers passed validation. Nothing was sent or saved. No payment or registration was processed.';
    byId('success').hidden=false;
    byId('success').focus();
  }catch(e){byId('error').textContent=e.message}
  finally{byId('send').disabled=false}
};
form.hidden=false;
