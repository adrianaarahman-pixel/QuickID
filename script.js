const SUPABASE_URL = 'https://yqkoncnbbwzldhazhpin.supabase.co';
const SUPABASE_KEY = 'sb_publishable_11p6-ziDdXZ2M7tNm9sMdQ_tj-Nnldf';

window.quickIdSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const form = document.querySelector('#profile-form');
const status = document.querySelector('#save-status');
function switchTab(tab, scroll = false) {const SUPABASE_URL = 'https://yqkoncnbbwzldhazhpin.supabase.co';
const SUPABASE_KEY = 'sb_publishable_11p6-ziDdXZ2M7tNm9sMdQ_tj-Nnldf';

window.quickIdSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const form = document.querySelector('#profile-form');
const status = document.querySelector('#save-status');
function switchTab(tab, scroll = false) {
  if (!['responder','student','hardware'].includes(tab)) tab = 'responder';
  document.querySelectorAll('.view').forEach(view => view.hidden = view.id !== `${tab}-view`);
  document.querySelectorAll('[data-tab]').forEach(button => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('active',active);
    if(active) button.setAttribute('aria-current','page'); else button.removeAttribute('aria-current');
  });
  if(scroll) document.querySelector('.tabs').scrollIntoView({behavior:'smooth',block:'start'});
}
document.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>{location.hash=button.dataset.tab;}));
window.addEventListener('hashchange',()=>{if(location.hash !== '#how-it-works') switchTab(location.hash.slice(1));});
switchTab(location.hash.slice(1));
async function loadPublicProfile() {
  const params = new URLSearchParams(window.location.search);
  const publicId = params.get('id');
if (publicId) {
  switchTab('responder');

  const tabs = document.querySelector('.tabs');
  if (tabs) {
    tabs.hidden = true;
  }
}

  function showUnavailable() {
    document.querySelector('#display-name').textContent = 'Profile unavailable';
    document.querySelector('#display-allergies').textContent = 'Not available';
    document.querySelector('#display-phone').textContent = 'Not available';
    document.querySelector('#contact-label').textContent = 'Emergency contact unavailable';
    document.querySelector('#btn-call-1').removeAttribute('href');
    document.querySelector('#initials').textContent = '—';
    document.querySelector('#profile-state').textContent = 'Private profile';
  }

  if (!publicId) {
    showUnavailable();
    return;
  }

  try {
    const { data, error } = await window.quickIdSupabase
      .rpc('get_public_emergency_profile', {
        profile_uuid: publicId
      });

    if (error) {
      console.error('Public profile error:', error);
      showUnavailable();
      return;
    }

    if (!data || data.length === 0) {
      showUnavailable();
      return;
    }

    render(data[0]);

  } catch (error) {
    console.error('Profile loading error:', error);
    showUnavailable();
  }
}function render(profile) {
  document.querySelector('#display-name').textContent = profile.display_name || 'Profile holder';

  document.querySelector('#display-allergies').textContent =
    profile.allergies || 'None provided';

  document.querySelector('#display-phone').textContent =
    profile.contact_phone || 'Not provided';

  document.querySelector('#contact-label').textContent =
    `Call ${profile.contact_name || 'Emergency contact'}`;

  document.querySelector('#btn-call-1').href =
    `tel:${(profile.contact_phone || '').replace(/[^+\d]/g, '')}`;

  document.querySelector('#initials').textContent =
    (profile.display_name || 'Q I')
      .split(/\s+/)
      .slice(0, 2)
      .map(word => word[0])
      .join('')
      .toUpperCase();

  document.querySelector('#profile-state').textContent = 'Saved profile';
}let profileReady = false;
async function loadProfile() {
  const button = document.querySelector('#save-button');
  button.disabled = true;

  try {
    const { data: sessionData, error: sessionError } =
      await window.quickIdSupabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!sessionData.session) {
      status.textContent = 'Please sign in using your email and password, then save your profile.';
      status.className = 'error';
      return;
    }

    const user = sessionData.session.user;

const { data, error } = await window.quickIdSupabase
  .from('emergency_profiles')
  .select('*')
  .eq('owner_id', user.id)
  .maybeSingle();

    if (error) throw error;

if (data) {
  form.elements['name'].value = data.display_name || '';
  form.elements['contact'].value = data.contact_name || '';
  form.elements['phone'].value = data.contact_phone || '';
  form.elements['allergies'].value = data.allergies || '';

  profileReady = true;
  status.textContent = 'Your saved profile has been loaded.';
} else {
      profileReady = true;
      status.textContent = 'No profile saved yet. Complete the form to create one.';
    }

  } catch (error) {
    status.textContent = error.message;
    status.className = 'error';
  } finally {
    button.disabled = false;
  }
}

loadProfile();

loadPublicProfile();
form.addEventListener('submit', async event => {
  event.preventDefault();

  const button = document.querySelector('#save-button');
  button.disabled = true;
  button.textContent = 'Saving profile…';

  status.className = '';
  status.textContent = 'Signing in and saving your profile…';

  try {
    const formData = new FormData(form);

    const email = formData.get('email');
    const password = formData.get('password');

    const { data: loginData, error: loginError } =
      await window.quickIdSupabase.auth.signInWithPassword({
        email,
        password
      });

    if (loginError) throw loginError;

    const user = loginData.user;

    const { data: existing, error: findError } = await window.quickIdSupabase
      .from('emergency_profiles')
      .select('id')
      .eq('owner_id', user.id)
      .maybeSingle();

    if (findError) throw findError;

    const profile = {
      owner_id: user.id,
      public_id: crypto.randomUUID(),
      display_name: formData.get('name'),
      contact_name: formData.get('contact'),
      contact_phone: formData.get('phone'),
      allergies: formData.get('allergies') || '',
      is_public: formData.get('is_public') === 'on'
    };

    let saveResult;

    if (existing) {
      delete profile.public_id;

      saveResult = await window.quickIdSupabase
        .from('emergency_profiles')
        .update(profile)
        .eq('owner_id', user.id);
    } else {
      saveResult = await window.quickIdSupabase
        .from('emergency_profiles')
        .insert(profile);
    }

    if (saveResult.error) throw saveResult.error;

    const { data: savedProfile, error: reloadError } = await window.quickIdSupabase
      .from('emergency_profiles')
      .select('*')
      .eq('owner_id', user.id)
      .single();

    if (reloadError) throw reloadError;

    form.elements['name'].value = savedProfile.display_name || '';
form.elements['contact'].value = savedProfile.contact_name || '';
form.elements['phone'].value = savedProfile.contact_phone || '';
form.elements['allergies'].value = savedProfile.allergies || '';
await loadPublicProfile();
    status.textContent = 'Profile saved successfully.';
    status.className = '';

    const toast = document.querySelector('#toast');
    toast.textContent = 'Your emergency profile has been saved.';
    toast.hidden = false;

    setTimeout(() => toast.hidden = true, 4000);

    profileReady = true;

    location.hash = 'responder';
    switchTab('responder', true);

  } catch (error) {
    status.textContent = error.message;
    status.className = 'error';
  } finally {
    button.disabled = false;
    button.textContent = 'Save emergency profile ↗️';
  }
});
let simTimer;
document.querySelectorAll('[data-product]').forEach(button=>button.addEventListener('click',()=>{
  clearTimeout(simTimer);
  document.querySelectorAll('[data-product]').forEach(product=>product.disabled=true);
  const output=document.querySelector('#sim-status');
  output.textContent=`Simulated ${button.dataset.product} detected. Opening emergency profile…`;
  simTimer=setTimeout(()=>{
    location.hash='responder';switchTab('responder',true);
    output.textContent='Simulation complete. Choose another wearable to try again.';
    document.querySelectorAll('[data-product]').forEach(product=>product.disabled=false);
  },1100);
}));

  if (!['responder','student','hardware'].includes(tab)) tab = 'responder';
  document.querySelectorAll('.view').forEach(view => view.hidden = view.id !== `${tab}-view`);
  document.querySelectorAll('[data-tab]').forEach(button => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('active',active);
    if(active) button.setAttribute('aria-current','page'); else button.removeAttribute('aria-current');
  });
  if(scroll) document.querySelector('.tabs').scrollIntoView({behavior:'smooth',block:'start'});
}
document.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>{location.hash=button.dataset.tab;}));
window.addEventListener('hashchange',()=>{if(location.hash !== '#how-it-works') switchTab(location.hash.slice(1));});
switchTab(location.hash.slice(1));
async function loadPublicProfile() {
  const params = new URLSearchParams(window.location.search);
  const publicId = params.get('id');

  function showUnavailable() {
    document.querySelector('#display-name').textContent = 'Profile unavailable';
    document.querySelector('#display-allergies').textContent = 'Not available';
    document.querySelector('#display-phone').textContent = 'Not available';
    document.querySelector('#contact-label').textContent = 'Emergency contact unavailable';
    document.querySelector('#btn-call-1').removeAttribute('href');
    document.querySelector('#initials').textContent = '—';
    document.querySelector('#profile-state').textContent = 'Private profile';
  }

  if (!publicId) {
    showUnavailable();
    return;
  }

  try {
    const { data, error } = await window.quickIdSupabase
      .rpc('get_public_emergency_profile', {
        profile_uuid: publicId
      });

    if (error) {
      console.error('Public profile error:', error);
      showUnavailable();
      return;
    }

    if (!data || data.length === 0) {
      showUnavailable();
      return;
    }

    render(data[0]);

  } catch (error) {
    console.error('Profile loading error:', error);
    showUnavailable();
  }
}function render(profile) {
  document.querySelector('#display-name').textContent = profile.display_name || 'Profile holder';

  document.querySelector('#display-allergies').textContent =
    profile.allergies || 'None provided';

  document.querySelector('#display-phone').textContent =
    profile.contact_phone || 'Not provided';

  document.querySelector('#contact-label').textContent =
    `Call ${profile.contact_name || 'Emergency contact'}`;

  document.querySelector('#btn-call-1').href =
    `tel:${(profile.contact_phone || '').replace(/[^+\d]/g, '')}`;

  document.querySelector('#initials').textContent =
    (profile.display_name || 'Q I')
      .split(/\s+/)
      .slice(0, 2)
      .map(word => word[0])
      .join('')
      .toUpperCase();

  document.querySelector('#profile-state').textContent = 'Saved profile';
}let profileReady = false;
async function loadProfile() {
  const button = document.querySelector('#save-button');
  button.disabled = true;

  try {
    const { data: sessionData, error: sessionError } =
      await window.quickIdSupabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!sessionData.session) {
      status.textContent = 'Please sign in using your email and password, then save your profile.';
      status.className = 'error';
      return;
    }

    const user = sessionData.session.user;

const { data, error } = await window.quickIdSupabase
  .from('emergency_profiles')
  .select('*')
  .eq('owner_id', user.id)
  .maybeSingle();

    if (error) throw error;

if (data) {
  form.elements['name'].value = data.display_name || '';
  form.elements['contact'].value = data.contact_name || '';
  form.elements['phone'].value = data.contact_phone || '';
  form.elements['allergies'].value = data.allergies || '';

  profileReady = true;
  status.textContent = 'Your saved profile has been loaded.';
} else {
      profileReady = true;
      status.textContent = 'No profile saved yet. Complete the form to create one.';
    }

  } catch (error) {
    status.textContent = error.message;
    status.className = 'error';
  } finally {
    button.disabled = false;
  }
}

loadProfile();

loadPublicProfile();
form.addEventListener('submit', async event => {
  event.preventDefault();

  const button = document.querySelector('#save-button');
  button.disabled = true;
  button.textContent = 'Saving profile…';

  status.className = '';
  status.textContent = 'Signing in and saving your profile…';

  try {
    const formData = new FormData(form);

    const email = formData.get('email');
    const password = formData.get('password');

    const { data: loginData, error: loginError } =
      await window.quickIdSupabase.auth.signInWithPassword({
        email,
        password
      });

    if (loginError) throw loginError;

    const user = loginData.user;

    const { data: existing, error: findError } = await window.quickIdSupabase
      .from('emergency_profiles')
      .select('id')
      .eq('owner_id', user.id)
      .maybeSingle();

    if (findError) throw findError;

    const profile = {
      owner_id: user.id,
      public_id: crypto.randomUUID(),
      display_name: formData.get('name'),
      contact_name: formData.get('contact'),
      contact_phone: formData.get('phone'),
      allergies: formData.get('allergies') || '',
      is_public: formData.get('is_public') === 'on'
    };

    let saveResult;

    if (existing) {
      delete profile.public_id;

      saveResult = await window.quickIdSupabase
        .from('emergency_profiles')
        .update(profile)
        .eq('owner_id', user.id);
    } else {
      saveResult = await window.quickIdSupabase
        .from('emergency_profiles')
        .insert(profile);
    }

    if (saveResult.error) throw saveResult.error;

    const { data: savedProfile, error: reloadError } = await window.quickIdSupabase
      .from('emergency_profiles')
      .select('*')
      .eq('owner_id', user.id)
      .single();

    if (reloadError) throw reloadError;

    form.elements['name'].value = savedProfile.display_name || '';
form.elements['contact'].value = savedProfile.contact_name || '';
form.elements['phone'].value = savedProfile.contact_phone || '';
form.elements['allergies'].value = savedProfile.allergies || '';
await loadPublicProfile();
    status.textContent = 'Profile saved successfully.';
    status.className = '';

    const toast = document.querySelector('#toast');
    toast.textContent = 'Your emergency profile has been saved.';
    toast.hidden = false;

    setTimeout(() => toast.hidden = true, 4000);

    profileReady = true;

    location.hash = 'responder';
    switchTab('responder', true);

  } catch (error) {
    status.textContent = error.message;
    status.className = 'error';
  } finally {
    button.disabled = false;
    button.textContent = 'Save emergency profile ↗️';
  }
});
let simTimer;
document.querySelectorAll('[data-product]').forEach(button=>button.addEventListener('click',()=>{
  clearTimeout(simTimer);
  document.querySelectorAll('[data-product]').forEach(product=>product.disabled=true);
  const output=document.querySelector('#sim-status');
  output.textContent=`Simulated ${button.dataset.product} detected. Opening emergency profile…`;
  simTimer=setTimeout(()=>{
    location.hash='responder';switchTab('responder',true);
    output.textContent='Simulation complete. Choose another wearable to try again.';
    document.querySelectorAll('[data-product]').forEach(product=>product.disabled=false);
  },1100);
}));
