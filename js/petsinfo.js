/* ============================================================
   Doppy — Pet Info (paso 2 del wizard de alta de mascota)
   ------------------------------------------------------------
   FIX 1: el script de Supabase en el HTML ahora usa la ruta UMD
   explícita (…/dist/umd/supabase.min.js), igual que en el resto
   del proyecto — la ruta genérica no siempre deja disponible
   `window.supabase`.

   FIX 2: resolver el owner_id ahora primero intenta usar el
   id_client que selpetdu.js ya dejó cacheado en localStorage
   ("doppy_client_id") en vez de volver a resolver la sesión desde
   cero. Si por algún motivo no está cacheado (por ejemplo, si se
   entra a esta página directamente sin pasar por selpetdu.html),
   cae al mismo mecanismo de siempre (auth -> users.auth_user_id),
   y si tampoco existe la fila en "users" todavía, la crea — igual
   que ya hace dashboarddu.js — en vez de simplemente fallar.
   ============================================================ */

let supabaseClient = null;
try {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
} catch (e) {
  console.error('No se pudo conectar a Supabase (revisa tu conexión a internet):', e);
}

/* Nombre de respaldo a partir del correo cuando no hay fila en "users".
   Solo letras y espacios, para cumplir la regla de nombres (ver CLAUDE.md):
   "ana_lopez92@x.com" → "ana lopez"; si no queda nada útil → "Usuario". */
function nombreDesdeEmail(email){
  const base = String(email || '').split('@')[0].replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g, ' ').trim().slice(0, 60);
  return base.length >= 2 ? base : 'Usuario';
}

// Se agregan turtle y lizard para que coincida con las 6 opciones de selpetdu.html.
const petTypes = {
  dog:    { image: 'assets/pets/dogd.png', label: 'Perro', value: 'Dog' },
  cat:    { image: 'assets/pets/catd.png', label: 'Gato', value: 'Cat' },
  bird:   { image: 'assets/pets/parrotd.png', label: 'Ave', value: 'Bird' },
  turtle: { image: 'assets/pets/turtled.png', label: 'Tortuga', value: 'Turtle' },
  rabbit: { image: 'assets/pets/rabitd.png', label: 'Conejo', value: 'Rabbit' },
  lizard: { image: 'assets/pets/lizardd.png', label: 'Lagartija', value: 'Lizard' }
};
const typeKeys = Object.keys(petTypes);

// Tomamos el tipo que el usuario ya eligió en selpetdu.html.
const pendingType = (localStorage.getItem('doppy_pending_pet_type') || '').toLowerCase();
let currentTypeIndex = typeKeys.includes(pendingType) ? typeKeys.indexOf(pendingType) : 0;

const petIcon = document.getElementById('petIcon');
const petTypeLabel = document.getElementById('petTypeLabel');
const changeTypeBtn = document.getElementById('changeTypeBtn');
const toast = document.getElementById('toast');

(function initPetType(){
  const key = typeKeys[currentTypeIndex];
  petIcon.src = petTypes[key].image;
  petTypeLabel.textContent = petTypes[key].label;
})();

function showToast(msg){
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(()=> toast.classList.remove('show'), 2200);
}

changeTypeBtn.addEventListener('click', () => {
  currentTypeIndex = (currentTypeIndex + 1) % typeKeys.length;
  const key = typeKeys[currentTypeIndex];
  petIcon.src = petTypes[key].image;
  petTypeLabel.textContent = petTypes[key].label;
});

document.querySelectorAll('.gender-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.gender-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
  });
});

document.getElementById('backBtn').addEventListener('click', () => {
  // Vuelve a elegir el tipo de mascota.
  window.location.href = 'selpetdu.html';
});

document.getElementById('helpBtn').addEventListener('click', () => {
  showToast('¿Necesitas ayuda? Escríbenos a soporte@doppy.app');
});

/* ---- Resolver el id_client (owner) del dueño logueado ---- */
async function getCurrentClientId(){
  // Camino rápido: selpetdu.js ya lo dejó cacheado.
  const cached = localStorage.getItem('doppy_client_id');
  if (cached) {
    console.log('[Doppy][petsinfo] Usando doppy_client_id cacheado:', cached);
    return Number(cached);
  }

  try{
    console.log('[Doppy][petsinfo] Sin cache — pidiendo sesión...');
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      console.warn('[Doppy] No hay sesión activa todavía.', authError);
      return null;
    }

    let { data, error } = await supabaseClient
      .from('users')
      .select('id_client')
      .eq('auth_user_id', user.id)
      .maybeSingle();

    if (error) {
      console.error('[Doppy][petsinfo] Error consultando "users":', error);
      return null;
    }

    if (!data) {
      // No debería pasar si vino del flujo normal, pero por las dudas se
      // crea acá también en vez de fallar directamente.
      const { data: inserted, error: insertErr } = await supabaseClient
        .from('users')
        .insert([{ auth_user_id: user.id, name: nombreDesdeEmail(user.email), email: user.email }])
        .select('id_client')
        .single();
      if (insertErr || !inserted) {
        console.error('[Doppy][petsinfo] No se pudo crear la fila de usuario:', insertErr);
        return null;
      }
      data = inserted;
    }

    localStorage.setItem('doppy_client_id', String(data.id_client));
    return data.id_client;
  }catch(err){
    console.error('[Doppy] Error obteniendo el cliente actual:', err);
    return null;
  }
}

const form = document.getElementById('petForm');
const nameField = document.getElementById('nameField');
const ageField = document.getElementById('ageField');
const breedField = document.getElementById('breedField');
const petName = document.getElementById('petName');
const petAge = document.getElementById('petAge');
const petBreed = document.getElementById('petBreed');
const continueBtn = document.getElementById('continueBtn');

/* ============================================================
   VALIDACIONES (mismas reglas en todo el proyecto, ver CLAUDE.md)
   ============================================================ */
const RE_NOMBRE_MASCOTA = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9' .-]{1,30}$/;
const RE_RAZA = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]{2,40}$/;
const EDAD_MAX = { years: 40, months: 24 };

function validarNombreMascota(v){
  if(!v) return 'Ingresa el nombre de tu mascota.';
  if(!RE_NOMBRE_MASCOTA.test(v) || !/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(v)) return 'Usa solo letras, números y espacios (máx. 30).';
  return null;
}
function validarEdad(raw, unit){
  if(raw === '') return 'Ingresa la edad.';
  if(!/^\d+$/.test(raw)) return 'La edad debe ser un número entero (sin decimales).';
  const n = Number(raw);
  if(n > EDAD_MAX[unit]) return unit === 'years' ? `La edad no puede superar ${EDAD_MAX.years} años.` : `Más de ${EDAD_MAX.months} meses: escríbela en años.`;
  return null;
}
function validarRaza(v){
  if(!v) return 'Ingresa la raza (o "Mestizo").';
  if(!RE_RAZA.test(v)) return 'La raza solo puede tener letras y espacios (2 a 40).';
  return null;
}

function setFieldError(field, msg){
  field.classList.toggle('invalid', !!msg);
  if(msg) field.querySelector('.error-msg').textContent = msg;
}

function validate(){
  // Se normalizan espacios repetidos antes de validar.
  petName.value = petName.value.trim().replace(/\s+/g, ' ');
  petBreed.value = petBreed.value.trim().replace(/\s+/g, ' ');
  const unit = document.getElementById('ageUnit').value === 'years' ? 'years' : 'months';

  const errName  = validarNombreMascota(petName.value);
  const errAge   = validarEdad(petAge.value.trim(), unit);
  const errBreed = validarRaza(petBreed.value);
  setFieldError(nameField, errName);
  setFieldError(ageField, errAge);
  setFieldError(breedField, errBreed);

  const first = [[errName, petName], [errAge, petAge], [errBreed, petBreed]].find(([e]) => e);
  if(first){ first[1].focus(); showToast(first[0]); }
  return !first;
}

function showFatalError(msg){
  console.error('[Doppy][petsinfo] ' + msg);
  showToast('❌ ' + msg);
  let banner = document.getElementById('doppyErrorBanner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'doppyErrorBanner';
    banner.style.cssText = 'position:fixed;top:0;left:0;right:0;background:#fee2e2;color:#991b1b;padding:12px 20px;font-size:13px;font-weight:600;z-index:999;text-align:center;';
    document.body.prepend(banner);
  }
  banner.textContent = '⚠️ ' + msg;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  console.log('[Doppy][petsinfo] Paso 1: submit disparado');

  // validate() ya marca los campos y muestra el primer error.
  if (!validate()) return;

  const gender = document.querySelector('.gender-btn.selected').dataset.gender === 'male' ? 'Male' : 'Female';
  const ageUnit = document.getElementById('ageUnit').value === 'years' ? 'years' : 'months';

  const data = {
    type: petTypes[typeKeys[currentTypeIndex]].label,
    name: petName.value.trim(),
    age: `${petAge.value} ${ageUnit}`,
    breed: petBreed.value.trim(),
    gender
  };
  console.log('[Doppy][petsinfo] Paso 2: datos validados:', data);

  continueBtn.disabled = true;
  continueBtn.textContent = 'Guardando…';

  try {
    const isMale = gender === 'Male';
    const isYears = ageUnit === 'years';
    const petRowId = localStorage.getItem('pet_row_id');

    console.log('[Doppy][petsinfo] Paso 3: resolviendo owner_id...');
    let ownerId = null;
    try {
      ownerId = await getCurrentClientId();
    } catch (ownerErr) {
      console.error('[Doppy][petsinfo] Error resolviendo owner_id:', ownerErr);
    }
    console.log('[Doppy][petsinfo] Paso 4: owner_id resuelto ->', ownerId);

    if (ownerId === null) {
      showFatalError('No se encontró sesión activa. Inicia sesión antes de registrar tu mascota.');
      return;
    }

    const petPayload = {
      // Se guarda en inglés (Dog, Cat…): es el valor que espera la base.
      petTypes: petTypes[typeKeys[currentTypeIndex]].value,
      pet_name: petName.value.trim(),
      pet_age: Number(petAge.value),
      pet_year: isYears,
      pet_breed: petBreed.value.trim(),
      pet_gender: isMale,
      owner_id: ownerId
    };
    console.log('[Doppy][petsinfo] Paso 5: payload listo:', petPayload);

    if (petRowId) {
      console.log('[Doppy][petsinfo] Paso 6: actualizando fila existente id=' + petRowId);
      const { error } = await supabaseClient
        .from('pets')
        .update(petPayload)
        .eq('id', petRowId);

      if (error) {
        showFatalError('Error al actualizar: ' + error.message);
        return;
      }
    } else {
      console.log('[Doppy][petsinfo] Paso 6: insertando fila nueva');
      const { data: inserted, error } = await supabaseClient
        .from('pets')
        .insert([petPayload])
        .select('id')
        .single();

      if (error) {
        showFatalError('Error al guardar: ' + error.message);
        return;
      }

      console.log('[Doppy][petsinfo] Paso 7: fila insertada con id=' + inserted.id);
      localStorage.setItem('pet_row_id', inserted.id);
      // Que el panel abra directamente la mascota recién creada.
      localStorage.setItem('doppy_current_pet_id', inserted.id);
    }

    localStorage.removeItem('doppy_pending_pet_type');
    showToast(`¡Listo! ${data.name} ya está en Doppy.`);
    console.log('[Doppy][petsinfo] Paso 8: guardado exitoso, redirigiendo...');

    setTimeout(() => {
      // Ya tiene sesión: directo a su panel (antes lo mandaba al login otra vez).
      window.location.href = 'dashboarddu.html';
    }, 900);

  } catch (err) {
    showFatalError('Error inesperado: ' + (err && err.message ? err.message : String(err)));
  } finally {
    continueBtn.disabled = false;
    continueBtn.textContent = 'Continuar ›';
  }
});

[petName, petAge, petBreed].forEach(input => {
  input.addEventListener('input', () => {
    input.closest('.field').classList.remove('invalid');
  });
});