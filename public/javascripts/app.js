// =============================================
// VARIABLES GLOBALES
// =============================================
var map;
var monumentos = [];
var loggedIn = false;

// =============================================
// INICIALIZACION
// =============================================
document.addEventListener('DOMContentLoaded', function () {
    inicializarMapa();
    cargarMonumentos();
    comprobarSesion();
    configurarEventos();
});

// =============================================
// MAPA LEAFLET
// =============================================
function inicializarMapa() {
    map = L.map('map').setView([36.7213, -4.4214], 15);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);
}

// =============================================
// FETCH - Cargar monumentos desde el geojson
// =============================================
function cargarMonumentos() {
    fetch('/data/monumentos.geojson')
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {
            monumentos = data.features;
            pintarMarcadores();
            pintarListado();
        })
        .catch(function (error) {
            console.error('Error cargando monumentos:', error);
        });
}

// =============================================
// MARCADORES EN EL MAPA
// =============================================
function pintarMarcadores() {
    monumentos.forEach(function (monumento) {
        var coords = monumento.geometry.coordinates;
        var lat = coords[1];
        var lng = coords[0];
        var nombre = monumento.properties.NOMBRE;

        var marker = L.marker([lat, lng]).addTo(map);
        marker.bindTooltip(nombre);

        marker.on('click', function () {
            centrarYMostrarInfo(monumento);
        });
    });
}

// =============================================
// LISTADO LATERAL (SIDEBAR)
// =============================================
function pintarListado() {
    var contenedor = document.getElementById('listado-monumentos');
    contenedor.innerHTML = '';

    monumentos.forEach(function (monumento) {
        var props = monumento.properties;
        var id = props.ID;

        var item = document.createElement('a');
        item.href = '#';
        item.className = 'list-group-item list-group-item-action d-flex justify-content-between align-items-start';

        var textoDiv = document.createElement('div');
        textoDiv.innerHTML =
            '<strong>' + props.NOMBRE + '</strong>' +
            '<br><small class="text-muted">' + props.DIRECCION + '</small>';

        item.appendChild(textoDiv);

        // Boton de favorito (solo si logueado)
        if (loggedIn) {
            var btnFav = document.createElement('button');
            btnFav.className = 'btn btn-sm p-0 ms-2';
            var esFav = esFavorito(id);
            btnFav.innerHTML = esFav
                ? '<i class="bi bi-heart-fill text-primary fs-5"></i>'
                : '<i class="bi bi-heart text-secondary fs-5"></i>';

            btnFav.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                toggleFavorito(id);
                pintarListado(); // refrescar
            });

            item.appendChild(btnFav);
        }

        // Click en el item -> centrar mapa + sweetalert
        item.addEventListener('click', function (e) {
            e.preventDefault();
            centrarYMostrarInfo(monumento);
        });

        contenedor.appendChild(item);
    });
}

// =============================================
// CENTRAR MAPA + SWEETALERT2
// =============================================
function centrarYMostrarInfo(monumento) {
    var coords = monumento.geometry.coordinates;
    var lat = coords[1];
    var lng = coords[0];
    var props = monumento.properties;

    // Centrar mapa con zoom
    map.setView([lat, lng], 17);

    // Mostrar info con SweetAlert2
    Swal.fire({
        title: props.NOMBRE,
        html:
            '<p><strong>Direccion:</strong> ' + props.DIRECCION + '</p>' +
            '<p>' + (props.DESCRIPCION || 'Sin descripcion disponible') + '</p>' +
            (props.HORARIOS ? '<p><strong>Horarios:</strong> ' + props.HORARIOS + '</p>' : '') +
            (props.PRECIOS ? '<p><strong>Precios:</strong> ' + props.PRECIOS + '</p>' : ''),
        icon: 'info',
        confirmButtonText: 'Ok',
        width: '600px'
    });
}

// =============================================
// LOGIN / LOGOUT
// =============================================
function configurarEventos() {
    // Boton Entrar del modal
    document.getElementById('btn-entrar').addEventListener('click', function () {
        var email = document.getElementById('login-email').value;
        var password = document.getElementById('login-password').value;

        fetch('/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email, password: password })
        })
            .then(function (res) { return res.json(); })
            .then(function (data) {
                if (data.ok) {
                    loggedIn = true;
                    actualizarUI();
                    // Cerrar modal
                    var modal = bootstrap.Modal.getInstance(document.getElementById('modalLogin'));
                    modal.hide();
                    // Limpiar form
                    document.getElementById('login-email').value = '';
                    document.getElementById('login-password').value = '';

                    Swal.fire({
                        icon: 'success',
                        title: 'Bienvenido',
                        text: 'Has iniciado sesion correctamente',
                        timer: 1500,
                        showConfirmButton: false
                    });
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: data.error
                    });
                }
            })
            .catch(function (err) {
                console.error('Error en login:', err);
            });
    });

    // Boton Logout
    document.getElementById('btn-logout').addEventListener('click', function () {
        fetch('/logout')
            .then(function (res) { return res.json(); })
            .then(function () {
                loggedIn = false;
                actualizarUI();
            });
    });
}

// Comprobar si hay sesion al cargar la pagina
function comprobarSesion() {
    fetch('/session')
        .then(function (res) { return res.json(); })
        .then(function (data) {
            loggedIn = data.loggedIn;
            actualizarUI();
        });
}

// Actualizar botones login/logout y refrescar listado
function actualizarUI() {
    var btnLogin = document.getElementById('btn-login');
    var btnLogout = document.getElementById('btn-logout');

    if (loggedIn) {
        btnLogin.classList.add('d-none');
        btnLogout.classList.remove('d-none');
    } else {
        btnLogin.classList.remove('d-none');
        btnLogout.classList.add('d-none');
    }

    // Refrescar listado para mostrar/ocultar favoritos
    pintarListado();
}

// =============================================
// FAVORITOS - LOCALSTORAGE
// =============================================
function getFavoritos() {
    var favs = localStorage.getItem('favoritos');
    return favs ? JSON.parse(favs) : [];
}

function esFavorito(id) {
    var favs = getFavoritos();
    return favs.indexOf(id) !== -1;
}

function toggleFavorito(id) {
    var favs = getFavoritos();
    var index = favs.indexOf(id);

    if (index === -1) {
        favs.push(id);
    } else {
        favs.splice(index, 1);
    }

    localStorage.setItem('favoritos', JSON.stringify(favs));
}
