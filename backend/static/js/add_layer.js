//import '../lib/node_modules/select-pure/dist/index.js';
//import 'select-pure'
/**
 * Chargement du content correspondant au
 * menu actif à l'ouverture du modal
 */
document.getElementById("add-layer-modal").addEventListener('show.bs.modal', event => {
    active_menu = document.getElementById("add-layer-menu").querySelector('input[type="radio"]:checked')
    switch (active_menu.getAttribute('target')) {
        case 'add-ref-layer':
            buildAddRefLayerContent()
            break
        case 'add-obs-layer':
            buildAddObsLayerForm()
            break
        case 'add-my-layer':
        case 'add-shared-layer':
        case 'add-new-layer':
        case 'add-imported-layer':
            buildMyImportedLayerContent()
            break
        case 'add-drawing-layer':
            buildMAddDrawingLayerContent()
            break
    }
})

/**
 * Gestion de l'action à réalisé après un click 
 * sur le bouton d'ajout d'une couche
 */
const layer_submit_button = document.getElementById("add-layer-submit")


layer_submit_button.addEventListener('click', event => {
    active_menu = document.getElementById("add-layer-menu").querySelector('input[type="radio"]:checked')
    switch (active_menu.getAttribute('target')) {
        case 'add-ref-layer':
            addRefLayerToMap()
            break
        case 'add-obs-layer':
            addObsLayerForm()
            break
        case 'add-my-layer':
        case 'add-shared-layer':
        case 'add-new-layer':
        case 'add-imported-layer':
            addImportedLayer()
            break
        case 'add-drawing-layer':
            addDrawingLayer()
            break
    }
})

/**
 * Fonctions permettant de récupérer la liste
 * des couches de référence disponible
 */
var getRefLayerList = function () {
    return fetch(APP_URL + "/api/layer/get_layers_list", {
        method: "GET",
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        credentials: "same-origin"
    })
        .then(res => {
            if (res.status != 200) {
                throw res/*.json();*/
            } else {
                return res.json()
            }
        })
        .catch(error => {
            default_message = "Erreur lors de la récupération de la liste des couches de référence"
            apiCallErrorCatcher(error, default_message)
            console.log(error)
        })
}

/**
 * Construction du contenu du div "add-ref-layer-content"
 */
var ref_layer_list = null
var buildAddRefLayerContent = function () {
    accordionAddRefLayerFilterInput.value = ''

    getRefLayerList().then(layer_list => {
        //Si getRefLayerList ne retourne rien alors on ne va pas plus loin
        if (!layer_list) {
            return
        }

        ref_layer_list = layer_list

        buildLayerListAccordion(ref_layer_list)

    })
}

var buildLayerListAccordion = function (layer_list) {

    var accordion_add_ref_layer_bloc = document.getElementById('accordion-add-ref-layer')

    //On réinitialise l'accordéon
    accordion_add_ref_layer_bloc.innerHTML = ""

    var i = 0
    layer_list.forEach(layer_group => {
        // Récupération du prototype
        let accordion_prototype = accordion_add_ref_layer_bloc.getAttribute('data-prototype')

        // Création des identifiants d'objet
        let accordion_add_ref_layer_heading_id = "accordion-add-ref-layer-heading-" + i
        let accordion_add_ref_layer_collapse_id = "accordion-add-ref-collapse-heading-" + i

        // On remplace les valeurs par défaut
        accordion_prototype = accordion_prototype.replace(/__GROUP_NAME__/g, layer_group.layer_group)
        accordion_prototype = accordion_prototype.replace(/__ACCORDION_HEADER_ID__/g, accordion_add_ref_layer_heading_id)
        accordion_prototype = accordion_prototype.replace(/__COLLAPSE_ID__/g, accordion_add_ref_layer_collapse_id)

        // Passage du prototype string vers element html
        template = document.createElement('template')
        template.innerHTML = accordion_prototype

        // On ajoute chaque couche du groupe
        layer_group.l_layers.forEach(layer => {
            var li = document.createElement('li');
            li.setAttribute('class', 'modal-ref-layer-item');
            /*li.classList.add("li-ref_layer")*/
            li.setAttribute('layer-id', layer.layer_id);

            var div_row = document.createElement('div')
            div_row.setAttribute('class', 'row')

            var div_col_11 = document.createElement('div')
            div_col_11.setAttribute('class', 'col-11')
            div_col_11.appendChild(document.createTextNode(layer.layer_label))


            var div_col_1 = document.createElement('div')
            div_col_1.setAttribute('class', 'col-1')

            // Si un UUID de métadonnée est associé à la couche, 
            // on ajoute l'icone d'accès à la métadonnée
            if (layer.layer_metadata_uuid) {
                var metadata_access_icon = document.createElement('i')
                metadata_access_icon.classList.add("bi")
                metadata_access_icon.classList.add("bi-card-list")
                metadata_access_icon.setAttribute('title', 'Ouvrir la fiche de métadonnées')
                metadata_access_icon.addEventListener('click', (event) => {
                    layer_id = event.currentTarget.closest(".modal-ref-layer-item").getAttribute("layer-id")
                    showLayerMetadata(layer_id)
                })

                div_col_1.appendChild(metadata_access_icon)
            }

            div_row.appendChild(div_col_11)
            div_row.appendChild(div_col_1)

            //li.appendChild(document.createTextNode(layer.layer_label))
            li.appendChild(div_row)

            template.content.querySelector(".modal-ref-layer-list").appendChild(li)

            // on active la coloration si on sur le "li"
            li.addEventListener('click', (event) => {
                if (event.target.classList.contains("col-11")) {

                    // On comence par désactiver tous les autres
                    let all_modal_ref_layer_item = document.getElementsByClassName('modal-ref-layer-item')
                    for (var i = 0; i < all_modal_ref_layer_item.length; i++) {
                        all_modal_ref_layer_item[i].classList.remove('active')
                    }
                    // uis on acitve l'élément cliqué
                    event.currentTarget.classList.add('active')
                }
            })
        })

        accordion_add_ref_layer_bloc.appendChild(template.content)

        // On passe au groupe suivant
        i++
    })
}

/**
 * Gestion du champ de recherche permettant de filtre l'acordion de ref_layer
 */
var accordionAddRefLayerFilterInput = document.getElementById("accordion-add-ref-layer-filter-input")
accordionAddRefLayerFilterInput.addEventListener('keyup', event => {
    var searchValue = normalizeText(accordionAddRefLayerFilterInput.value)

    if (searchValue == '') {
        buildLayerListAccordion(ref_layer_list)
    } else {
        const filtered_layer_list = ref_layer_list.map(group => {
            const filteredLayers = group.l_layers.filter(layer =>
                normalizeText(layer.layer_label).includes(searchValue)
            )

            if (filteredLayers.length > 0) {
                return {
                    ...group,
                    l_layers: filteredLayers
                }
            }

            return null;
        }).filter(group => group !== null)


        buildLayerListAccordion(filtered_layer_list)
    }

})

/**
 * Action de cliquer sur les boutons de selection 
 * du type de couche
 */
/* btn-add-ref-layer */
document.getElementById('btn-add-ref-layer').addEventListener('click', event => {
    buildAddRefLayerContent()
})
/* btn-add-obs-layer */
document.getElementById('btn-add-obs-layer').addEventListener('click', event => {
    buildAddObsLayerForm()
})
/* btn-add-imported-layer */
document.getElementById('btn-add-imported-layer').addEventListener('click', event => {
    buildMyImportedLayerContent()
})

/**
 * Ajoute une couche de référence à la carte
 */
var addRefLayerToMap = async function () {
    let active_layer = document.querySelector('.modal-ref-layer-item.active')
    let ref_layer_id = active_layer.getAttribute('layer-id')

    if (ref_layer_id) {
        layer_submit_button.disabled = true
        document.getElementById('loading-spinner').style.display = 'inline-block'

        await callApiForRefLayer(ref_layer_id)
    }
}

var callApiForRefLayer = async ref_layer_id => {
    //async callApiForRefLayer(ref_layer_id){
    controller = new AbortController;
    signal = controller.signal;

    return fetch(APP_URL + "/api/ref_layer/" + ref_layer_id, {
        method: "GET",
        signal: signal,
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        credentials: "same-origin"
    })
        .then(res => {
            if (res.status != 200) {
                throw res;
            } else {
                return res.json()
            }
        }).then(data => {

            var layerType = "refLayerReadOnly"
            if (data.desc_layer.layer_is_editable == true) {
                layerType = "refLayerEditable"
            }

            layer = addGeojsonLayer(data, layerType)
            addLayerModal.hide()
            layer_submit_button.disabled = false
            document.getElementById('loading-spinner').style.display = 'none'

            return layer
        })
        .catch(error => {
            layer_submit_button.disabled = false
            document.getElementById('loading-spinner').style.display = 'none'

            switch (error.status) {
                case 403:
                    error_message = "[Erreur 403-1] - L'utilisateur ne possède pas l'auhorization de consulter la couche demandée"
                    break
                case 404:
                    error_message = "Erreur lors de la récupération de le des couches - Veuillez contacter l'administrateur du site"
                    break;
                default:
                    error_message = "Demande de données annulée"
            }

            /*if (error.message) {
                default_message = "Demande de données annulée"
            } else {
                default_message = "Erreur lors de la récupération de la liste des couches de référence"
            }*/
            console.error(error)
            apiCallErrorCatcher("error", error_message)
        })
}


/**
 * Gestion du formulaire de recherche de données d'observation
 *//**
* Appel API pour récupérer la liste des groupe taxonomique
*/
var getRegneList = function () {
    return fetch(APP_URL + "/api/layer/get_regne_list", {
        method: "GET",
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        credentials: "same-origin"
    })
        .then(res => {
            if (res.status != 200) {
                throw res
            } else {
                return res.json()
            }
        })
        .catch(error => {
            default_message = "Erreur lors de la récupération de la liste des regnes"
            apiCallErrorCatcher(error, default_message)
        })
}

/**
 * Appel API pour récupérer la liste des groupe taxonomique
 */
var getGroupTaxoList = function () {
    return fetch(APP_URL + "/api/layer/get_group_taxo_list", {
        method: "GET",
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        credentials: "same-origin"
    })
        .then(res => {
            if (res.status != 200) {
                throw res
            } else {
                return res.json()
            }
        })
        .catch(error => {
            default_message = "Erreur lors de la récupération de la liste des groupes taxonomiques"
            apiCallErrorCatcher(error, default_message)
        })
}

/**
 * Appel API pour la récupération de la liste des status
 */
var getStatutList = function () {
    return fetch(APP_URL + "/api/layer/get_statut_list", {
        method: "GET",
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        credentials: "same-origin"
    })
        .then(res => {
            if (res.status != 200) {
                throw res
            } else {
                return res.json()
            }
        })
        .catch(error => {
            default_message = "Erreur lors de la récupération de la liste des statuts"
            apiCallErrorCatcher(error, default_message)
        })
}

/**
 * Appel API pour la récupération de la liste des communes
 */
var getCommuneList = function () {
    return fetch(APP_URL + "/api/layer/get_commune_list", {
        method: "GET",
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        credentials: "same-origin"
    })
        .then(res => {
            if (res.status != 200) {
                throw res
            } else {
                return res.json()
            }
        })
        .catch(error => {
            default_message = "Erreur lors de la récupération de la liste des commune"
            apiCallErrorCatcher(error, default_message)
        })
}

/**
 * Appel API pour la récupération de la liste des echelles de restitution
 */
var getScaleList = function () {
    return fetch(APP_URL + "/api/layer/get_scale_list", {
        method: "GET",
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        credentials: "same-origin"
    })
        .then(res => {
            if (res.status != 200) {
                throw res
            } else {
                return res.json()
            }
        })
        .catch(error => {
            default_message = "Erreur lors de la récupération de la liste des échelles de restitution"
            apiCallErrorCatcher(error, default_message)
        })
}

/**
 * Création de la liste des cases à cocher des groupes de statuts
 */
var getGroupStatusList = function () {
    return fetch(APP_URL + "/api/layer/get_group_statut_list", {
        method: "GET",
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        credentials: "same-origin"
    })
        .then(res => {
            if (res.status != 200) {
                throw res
            } else {
                return res.json()
            }
        })
        .catch(error => {
            default_message = "Erreur lors de la récupération de la liste des groupe de statut"
            apiCallErrorCatcher(error, default_message)
        })
}

/**
 * Initialisation des liste déroulante
 */
var buildAddObsLayerForm = function () {
    // ré-initialisation du formulaire
    document.getElementById("selected-taxon").innerHTML = ""
    document.getElementById("form-add-obs-layer-infrataxon-checkbox").checked = false
    document.getElementById("form-add-obs-layer-regne-value").value = ""
    document.getElementById("form-add-obs-layer-grp-tax-value").value = ""
    document.getElementById("form-add-obs-layer-date-start").value = ""
    document.getElementById("form-add-obs-layer-date-end").value = ""
    document.getElementById("form-add-obs-layer-periode-start").value = ""
    document.getElementById("form-add-obs-layer-periode-end").value = ""
    document.getElementById("form-add-obs-layer-statut-value").value = ""
    let checkboxes = document.getElementById("form-group-status-checkboxes").querySelectorAll("input[type=checkbox]")
    for (var i = 0; i < checkboxes.length; i++) {
        checkboxes[i].checked = false
    }
    document.getElementById("form-add-obs-layer-commune-value").value = ""
    document.getElementById("form-add-obs-layer-altitude-min").value = ""
    document.getElementById("form-add-obs-layer-altitude-max").value = ""
    document.getElementById("form-add-obs-layer-restitution-value").value = ""
    document.getElementById("form-add-obs-layer-scale-value").value = ""

    // Liste des statuts
    getStatutList().then(statut_list => {
        document.getElementById("form-add-obs-layer-select-statut").innerHTML = "";
        new SelectPure("#form-add-obs-layer-select-statut", {
            options: statut_list,
            multiple: true,
            icon: "bi bi-x",
            inlineIcon: false,
            autocomplete: true,
            onChange: values => {
                document.getElementById("form-add-obs-layer-statut-value").value = JSON.stringify(values)
            }
        });
    })

    // Liste des groupes taxonomiques
    getRegneList().then(regne_list => {
        document.getElementById("form-add-obs-layer-select-regne").innerHTML = "";
        new SelectPure("#form-add-obs-layer-select-regne", {
            options: regne_list,
            multiple: true,
            icon: "bi bi-x",
            inlineIcon: false,
            autocomplete: true,
            onChange: values => {
                document.getElementById("form-add-obs-layer-regne-value").value = JSON.stringify(values)
            }
        });
    })

    // Liste des groupes taxonomiques
    getGroupTaxoList().then(group_taxo_list => {
        document.getElementById("form-add-obs-layer-select-grp-tax").innerHTML = "";
        new SelectPure("#form-add-obs-layer-select-grp-tax", {
            options: group_taxo_list,
            multiple: true,
            icon: "bi bi-x",
            inlineIcon: false,
            autocomplete: true,
            onChange: values => {
                document.getElementById("form-add-obs-layer-grp-tax-value").value = JSON.stringify(values)
            }
        });
    })

    // Liste des communes
    getCommuneList().then(commune_list => {
        document.getElementById("form-add-obs-layer-select-commune").innerHTML = "";
        new SelectPure("#form-add-obs-layer-select-commune", {
            options: commune_list,
            multiple: true,
            icon: "bi bi-x",
            inlineIcon: false,
            autocomplete: true,
            onChange: values => {
                document.getElementById("form-add-obs-layer-commune-value").value = JSON.stringify(values)
            }
        });
    })

    // Liste des types de restitution
    const l_restitutions = [
        {
            label: "Nombre de taxons",
            value: "rt",
        },
        {
            label: "Nombre d'observation",
            value: "po",
        },
        {
            label: "Répartition",
            value: "re",
        },
    ]
    document.getElementById("form-add-obs-layer-select-restitution").innerHTML = "";
    new SelectPure("#form-add-obs-layer-select-restitution", {
        options: l_restitutions,
        multiple: false,
        icon: "bi bi-x",
        inlineIcon: false,
        onChange: values => {
            document.getElementById("form-add-obs-layer-restitution-value").value = String(values)
        }
    });

    // Liste des echelles de restitution
    getScaleList().then(scale_list => {
        //Ajout de l'echelle brut
        //scale_list.unshift({ label: "Données brutes", value: 999 })

        document.getElementById("form-add-obs-layer-select-scale").innerHTML = "";
        new SelectPure("#form-add-obs-layer-select-scale", {
            options: scale_list,
            multiple: false,
            icon: "bi bi-x",
            inlineIcon: false,
            onChange: values => {
                // Gestion de l'affichage de l'alerte en cas de sélection d'une restituion brute
                document.getElementById("brut-data-warning").classList.add("hide")
                if (values == 999) {
                    document.getElementById("brut-data-warning").classList.remove("hide")
                }

                document.getElementById("form-add-obs-layer-scale-value").value = JSON.stringify(values)
            }
        });
    })

    // Liste de checkbox des groupes de statuts
    getGroupStatusList().then(group_status_list => {

        document.getElementById("form-group-status-checkboxes").innerHTML = "";


        group_status_list.forEach(group_status => {

            var div = document.createElement("div")
            div.classList.add("form-group")

            var input = document.createElement("input")
            input.setAttribute("type", "checkbox")
            input.setAttribute("data-value", group_status.value)
            input.setAttribute("id", "form-add-obs-checkbox-group-statut-" + group_status.value)
            div.append(input)

            var label = document.createElement("label")
            label.setAttribute("for", "form-add-obs-checkbox-group-statut-" + group_status.value)
            label.setAttribute("toggle-tooltip", "tooltip")
            label.setAttribute("data-bs-placement", "right")
            label.setAttribute("data-bs-trigger", "hover")
            label.setAttribute("title", group_status.description)
            label.innerHTML = group_status.label
            div.append(label)

            document.getElementById("form-group-status-checkboxes").append(div)

            // Activation du tooltip
            new bootstrap.Tooltip(label)


        })


    })
}

/**
 * Gestion / initialisation des champs date
 */
// Formatage de la date du jour pour l'input
var today = new Date();
var dd = today.getDate();
var mm = today.getMonth() + 1; //January is 0!
var yyyy = today.getFullYear();
if (dd < 10) {
    dd = '0' + dd
}
if (mm < 10) {
    mm = '0' + mm
}
today = yyyy + "-" + mm + "-" + dd

// On détermine la date max
document.getElementById("form-add-obs-layer-date-start").setAttribute("max", today)
document.getElementById("form-add-obs-layer-date-end").setAttribute("max", today)

// Lorsque date min change, on modifie la valeur mini de date-end
document.getElementById("form-add-obs-layer-date-start").addEventListener("change", event => {
    if (event.target.value) {
        document.getElementById("form-add-obs-layer-date-start").style.color = "#000"
        document.getElementById("form-add-obs-layer-date-end").setAttribute("min", event.target.value)
    } else {
        document.getElementById("form-add-obs-layer-date-start").style.color = "#8e8e8e"
        document.getElementById("form-add-obs-layer-date-end").setAttribute("min", "")
    }
})

document.getElementById("form-add-obs-layer-date-end").addEventListener("change", event => {
    if (event.target.value) {
        document.getElementById("form-add-obs-layer-date-end").style.color = "#000"
        document.getElementById("form-add-obs-layer-date-start").setAttribute("max", event.target.value)
    } else {
        document.getElementById("form-add-obs-layer-date-end").style.color = "#8e8e8e"
        document.getElementById("form-add-obs-layer-date-start").setAttribute("max", today)
    }
})

/**
 * Gestion du champ taxon
 * appel à l'API GeoNature pour autocomplétion
 */
// Fonction réalisant l'appel API pour l'auto complétion
var getAutocompleteTaxon = function (search_name) {

    document.cookie = "token=" + getCookie("token")

    return fetch("api/taxons_autocomplete?search_name=" + search_name + "&limit=20", {
        method: "GET",
        signal: signal,
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        credentials: "same-origin"
    })
        .then(res => {
            if (res.status != 200) {
                throw res
            } else {
                return res.json()
            }
        })
        .catch(error => {
            default_message = "Erreur lors de l'autocompétion du taxon"

            console.log(error)
            //apiCallErrorCatcher(error, default_message)
        })
}

// Lancement de la recherche d'auto-complétion
document.getElementById("search-taxon-input").addEventListener("keyup", event => {

    if (controller !== undefined) {
        // Cancel the previous request
        controller.abort();
    }

    if ("AbortController" in window) {
        controller = new AbortController;
        signal = controller.signal;
    }

    //On vide le bloc affichant le résultat de la recherche
    document.getElementById("taxon-autocomplete").innerHTML = ""

    var search_name = event.target.value

    document.getElementById("taxon-autocomplete-spinner").style.display = "block"

    // On lance la recherche s'l y a plus de trois caractère de tapé
    if (search_name.length >= 3) {


        getAutocompleteTaxon(search_name).then(taxon_list => {
            // On aliment le bloc d'affichage des résultat que s'il y a des résultat
            if (taxon_list) {
                //Création des élément HTML de la liste des résultats
                taxon_list.forEach(taxon => {
                    var div = document.createElement('div')
                    div.classList.add("taxon-autocomplete-option")
                    div.setAttribute("data-value", taxon.cd_nom)
                    div.setAttribute("lb-nom", taxon.lb_nom)
                    div.innerHTML = taxon.search_name

                    // On ajoute un listener lors d'un clique sur un des éléments
                    // qui ajoute le taxon cliqué dans la lsite des taxon sélectionné
                    div.addEventListener('click', (event) => {
                        var li = document.createElement("li")
                        li.setAttribute("cdnom", event.currentTarget.getAttribute("data-value"))

                        var i = document.createElement("i")
                        i.classList.add("bi")
                        i.classList.add("bi-trash")
                        i.setAttribute("title", "Retirer le taxon des filtres")
                        i.addEventListener("click", event => {
                            event.target.parentNode.remove()
                        })

                        li.append(i)

                        text = document.createTextNode(" " + event.currentTarget.getAttribute("lb-nom"));
                        li.append(text)

                        document.getElementById("selected-taxon").append(li)

                        document.getElementById("search-taxon-input").value = ""
                    })

                    document.getElementById("taxon-autocomplete").append(div)
                })
                //On affiche le div recevant le réseultat de la recherche
                document.getElementById("taxon-autocomplete").style.display = "block"
            }
            // On arrête le spinner
            document.getElementById("taxon-autocomplete-spinner").style.display = "none"
        })
    } else {
        // On arrête le spinner s'il y a moins de 3 caractères
        document.getElementById("taxon-autocomplete-spinner").style.display = "none"
    }
})

// Gestion de la fermeture de la liste des propositions de taxon
document.onclick = function (e) {
    if (e.target.id !== 'taxon-autocomplete') {
        //element clicked wasn't the div; hide the div
        document.getElementById("taxon-autocomplete").style.display = 'none';
    }
};

/**
 * Fonction ajoutant une couche à partir des données d'observation
 * en fonction du paramétrage des filtres
 */

var addObsLayerForm = function () {
    //Vérification de la validité du formulaire
    if (checkFormAddObsLayerRequiredField()) {
        formdata = buildObsLayerFormData()
        // On affiche le spinner
        layer_submit_button.disabled = true
        document.getElementById('loading-spinner').style.display = 'inline-block'

        getObsLayerGeojson(formdata).then(data => {
            //On masque le spinner
            layer_submit_button.disabled = false
            document.getElementById('loading-spinner').style.display = 'none'
        })
    }
}

/**
 * Sérialisation du formulaire
 */
var buildObsLayerFormData = function () {
    cd_nom_list = []
    document.getElementById("selected-taxon").querySelectorAll("li").forEach(li => {
        cd_nom_list.push(Number(li.getAttribute("cdnom")))
    })

    include_infra_taxon = document.getElementById("form-add-obs-layer-infrataxon-checkbox").checked

    regne_list = []
    if (document.getElementById("form-add-obs-layer-regne-value").value) {
        regne_list = JSON.parse(document.getElementById("form-add-obs-layer-regne-value").value)
    }

    grp_taxon_list = []
    if (document.getElementById("form-add-obs-layer-grp-tax-value").value) {
        grp_taxon_list = JSON.parse(document.getElementById("form-add-obs-layer-grp-tax-value").value)
    }

    date_min = document.getElementById("form-add-obs-layer-date-start").value
    date_max = document.getElementById("form-add-obs-layer-date-end").value

    periode_min = document.getElementById("form-add-obs-layer-periode-start").value
    periode_max = document.getElementById("form-add-obs-layer-periode-end").value

    status_list = []
    if (document.getElementById("form-add-obs-layer-statut-value").value) {
        JSON.parse(document.getElementById("form-add-obs-layer-statut-value").value).forEach(status => {
            status_list.push(Number(status))
        })
    }

    grp_status_list = []
    document.getElementById("form-group-status-checkboxes").querySelectorAll("input").forEach(checkbox => {
        if (checkbox.checked) {
            grp_status_list.push(Number(checkbox.getAttribute("data-value")))
        }
    })

    commune_list = []
    if (document.getElementById("form-add-obs-layer-commune-value").value) {
        commune_list = JSON.parse(document.getElementById("form-add-obs-layer-commune-value").value)
    }


    altitude_min = document.getElementById("form-add-obs-layer-altitude-min").value
    altitude_min = altitude_min.trim() === "" ? null : Number(altitude_min);
    altitude_max = document.getElementById("form-add-obs-layer-altitude-max").value
    altitude_max = altitude_max.trim() === "" ? null : Number(altitude_max);

    restitution = String(document.getElementById("form-add-obs-layer-restitution-value").value)

    scale = Number(document.getElementById("form-add-obs-layer-scale-value").value)

    formdata = {
        "cd_nom_list": cd_nom_list,
        "include_infra_taxon": include_infra_taxon,
        "regne_list": regne_list,
        "grp_taxon_list": grp_taxon_list,
        "date_min": date_min,
        "date_max": date_max,
        "periode_min": periode_min,
        "periode_max": periode_max,
        "status_list": status_list,
        "grp_status_list": grp_status_list,
        "commune_list": commune_list,
        "altitude_min": altitude_min,
        "altitude_max": altitude_max,
        "restitution": restitution,
        "scale": scale
    }
    return formdata
}

/**
 * Vérification du respect des champs obligatoire 
 * du formulaire d'ajout d'une couche de données d'observation
 */
var checkFormAddObsLayerRequiredField = function () {
    var form = document.getElementById("form-add-obs-layer")

    var formIsValid = true

    // Vérification que le ype de restitution est renseigné
    form_field = form.querySelector("#form-add-obs-layer-restitution-value")
    form_field.parentNode.querySelector("label").style.color = "#000"
    if (!checkRequired(form_field.value)) {
        form_field.parentNode.querySelector("label").style.color = "#f00"
        formIsValid = false
    }

    // Vérification que l'echelle de restitution est renseigné
    form_field = form.querySelector("#form-add-obs-layer-scale-value")
    form_field.parentNode.querySelector("label").style.color = "#000"
    if (!checkRequired(form_field.value)) {
        form_field.parentNode.querySelector("label").style.color = "#f00"
        formIsValid = false
    }

    return formIsValid
}

/**
 * Appel API pour récupérer les données à afficher
 */
var getObsLayerGeojson = function (formdata) {
    controller = new AbortController;
    signal = controller.signal;

    return fetch(APP_URL + "/api/layer/get_obs_layer_data", {
        method: "POST",
        signal: signal,
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        credentials: "same-origin",
        body: JSON.stringify(formdata)
    })
        .then(res => {
            if (res.status == 400) {
                res.json().then(err => {
                    console.log(JSON.stringify(err.message[0]))
                    apiCallErrorCatcher("error", JSON.stringify(err.message[0]))
                })
            } else if (res.status != 200) {
                // En envoi l"erreur dans le catch
                throw res;
            } else {
                return res.json()
            }
        })
        .then(data => {
            if (data.geojson_layer.features) {
                additional_data = { "formdata": formdata, }
                layer = addGeojsonLayer(data, "obsLayer", additional_data)
                addLayerModal.hide()

                layer_submit_button.disabled = false
                document.getElementById('loading-spinner').style.display = 'none'

                return layer
            } else {
                throw "Aucune donnée trouvée";
            }
        })
        .catch(error => {

            layer_submit_button.disabled = false
            document.getElementById('loading-spinner').style.display = 'none'

            if (error.message) {
                error = "Demande de données annulée"
            }

            if (typeof error == "string") {
                apiCallErrorCatcher("error", error)
            } else {
                if (error.status == 500) {
                    default_message = "Erreur lors de la récupération de la couche de données d'observation"
                    apiCallErrorCatcher(default_message, default_message)
                } else {
                    default_message = "Erreur lors de la récupération de la couche de données d'observation"
                    apiCallErrorCatcher("error", default_message)
                }


            }
        })
}

/**
 * Annulation de la demande de récupération d'une couche de données
 */
document.getElementById("add-layer-cancel").addEventListener("click", event => {
    if (controller !== undefined) {
        // Cancel the previous request
        controller.abort();
    }
})

/*********************************
 * GESTION DE L'IMPORT DE COUCHE
 *********************************/

/**
 * Gestion de l'ouverture de la page d'import de données
 */
var imported_layer_list = ''
var buildMyImportedLayerContent = function () {

    /* On vide le forumlaire d'import */
    document.getElementById("form-upload-layer-select-format").selectedIndex = 0
    document.getElementById("form-upload-layer-data-name").value = ''
    document.getElementById("form-upload-layer-files").value = ''
    document.getElementById("form-upload-layer-file-list").innerHTML = ''
    document.getElementById("upload-layer-format-shp-warning").classList.add("hide")
    document.getElementById("upload-layer-format-tab-warning").classList.add("hide")
    document.getElementById("form-group-upload-layer-select-layer-if-multiple").classList.add("hide")
    document.getElementById("form-upload-layer-select-layer-if-multiple").innerHTML = ""

    // On ré-initialise le filtre sur les données déjà importées
    importedLayerFilterInput.value = ''

    /* Récupération de la liste des couches déjà importées par l'utilisateur */
    getImportedLayerList().then(data => {
        imported_layer_list = data
        buildImportedLayerList(imported_layer_list)
    })
}

/**
 * Filtre sur la liste des couches importé
 */
var importedLayerFilterInput = document.getElementById("imported-layer-filter-input")
importedLayerFilterInput.addEventListener('keyup', event => {
    var searchValue = normalizeText(importedLayerFilterInput.value)

    if (searchValue == '') {
        buildImportedLayerList(imported_layer_list)
    } else {
        const filtered_imported_layer = imported_layer_list.filter(item =>
            normalizeText(item.imported_layer_name).includes(searchValue)
        )

        buildImportedLayerList(filtered_imported_layer)
    }
})

var buildImportedLayerList = function (layer_list) {
    /* Mise en forme de la liste des couches importées */
    var my_imported_layer_list = document.getElementById("my_imported_layer_list")

    my_imported_layer_list.innerHTML = ''

    layer_list.forEach(layer => {
        var li = document.createElement('li');
        li.setAttribute('class', 'modal-imported-layer-item');
        li.setAttribute('imported-layer-id', layer.imported_layer_id);

        var row = document.createElement('div');
        row.classList.add("row")

        var col1 = document.createElement('div');
        col1.classList.add("col-9")

        // Gestion du nom de la couche
        var div_imported_layer_name = document.createElement('div');
        div_imported_layer_name.innerHTML = layer.imported_layer_name
        col1.appendChild(div_imported_layer_name)

        // Gestion des date (import / dernier accès)
        var div_imported_layer_date = document.createElement('div');
        div_imported_layer_date.classList.add("imported_layer_date")

        var import_date = new Date(layer.imported_layer_import_date)
        var last_view = new Date(layer.imported_layer_last_view)

        div_imported_layer_date.innerHTML = "Date d'import : " + import_date.toLocaleString('fr-FR') + " | " + "Dernier accès : " + last_view.toLocaleString('fr-FR')
        col1.appendChild(div_imported_layer_date)

        // Création de l'élément de suppression d'une couche importée
        col2 = document.createElement('div');
        col2.classList.add("text-end")

        var i = document.createElement('i');
        i.classList.add("bi")
        i.classList.add("bi-trash-fill")
        i.classList.add("delete-imported-layer")
        i.setAttribute("title", "Supprimer la couche")

        i.addEventListener('click', (event) => {
            event.currentTarget.closest("li").querySelector(".confirm-delete-imported-layer-div").classList.remove("hide")
            event.currentTarget.classList.add("hide")
        })

        // Gestion de la confirmation de suppression
        var div_confirm_delete = document.createElement('div');
        div_confirm_delete.classList.add("hide", "div-confirm-delete", "confirm-delete-imported-layer-div")
        div_confirm_delete.innerHTML = "Etes-vous sûr ?"

        var div_btn = document.createElement('div');
        // Boutton de confirmation de suppression
        var btn_confirm_delete = document.createElement('button');
        btn_confirm_delete.innerHTML = 'Oui'
        btn_confirm_delete.classList.add("btn", "btn-danger", "me-1", "btn-confirm-delete-imported-layer")

        // Spinner indiquant la suppression en cours
        var div_spinner = document.createElement('div')
        div_spinner.classList.add("spinner-grow", "spinner-grow-sm", "hide", "delete-imported-layer-spinner")
        btn_confirm_delete.prepend(div_spinner)

        div_btn.append(btn_confirm_delete)

        btn_confirm_delete.addEventListener('click', (event) => {
            var li = event.currentTarget.closest("li")
            let layer_id = li.getAttribute("imported-layer-id")

            // On désactive le boutton
            var btn_confirm_delete = li.querySelector(".btn-confirm-delete-imported-layer")
            btn_confirm_delete.disabled = true

            // On active le spinner 
            btn_confirm_delete.querySelector(".delete-imported-layer-spinner").classList.remove("hide")

            // Appel API pour suppression de la données
            fetch(APP_URL + "/api/imported_layer/" + layer_id, {
                method: 'DELETE',
            }).then(res => {
                if (res.status != 200) {
                    // En envoi l"erreur dans le catch
                    throw res;
                } else {
                    li.remove()
                }
            }).catch(error => {
                default_message = "Erreur lors de la supression de la couche importé"
                apiCallErrorCatcher(default_message, default_message)
            })
        })

        // Boutton d'annulation de suppression
        var btn_cancel_delete = document.createElement('button');
        btn_cancel_delete.innerHTML = 'Annuler'
        btn_cancel_delete.classList.add("btn", "btn-warning", "btn-cancel-delete-imported-layer")
        div_btn.append(btn_cancel_delete)

        btn_cancel_delete.addEventListener('click', (event) => {
            event.currentTarget.closest("div.div-confirm-delete").classList.add("hide")
            event.currentTarget.closest("li").querySelector(".delete-imported-layer").classList.remove("hide")
        })

        div_confirm_delete.append(div_btn)

        col2.appendChild(i)
        col2.appendChild(div_confirm_delete)

        col2.classList.add("col-3")

        // Ajout du bloc
        row.appendChild(col1)
        row.appendChild(col2)
        li.appendChild(row)

        my_imported_layer_list.appendChild(li)

        // on active la coloration si on sur le "li"
        li.addEventListener('click', (event) => {
            // On comence par désactiver tous les autres
            let all_modal_imported_layer_item = document.getElementsByClassName('modal-imported-layer-item')
            for (var i = 0; i < all_modal_imported_layer_item.length; i++) {
                all_modal_imported_layer_item[i].classList.remove('active')
            }
            // puis on acitve l'élément cliqué
            event.currentTarget.classList.add('active')
        })
    })
}

/**
 * Fonctions permettant de récupérer la liste
 * des couches importées disponible
 */
var getImportedLayerList = function () {
    return fetch(APP_URL + "/api/imported_layer/get_layers_list", {
        method: "GET",
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        credentials: "same-origin"
    })
        .then(res => {
            if (res.status != 200) {
                throw res/*.json();*/
            } else {
                return res.json()
            }
        })
        .catch(error => {
            default_message = "Erreur lors de la récupération de la liste des couches importées"
            apiCallErrorCatcher(error, default_message)
        })
}

/**
 * Gestion de l'alerte en fonction du format de fichier
 * Et gestion du filtre sur les extension au niveau de  l'input "files"
 */
document.getElementById("form-upload-layer-select-format").onchange = function (e) {
    // On récupère la valeur sélectionné
    selectedFormat = e.currentTarget.value
    sourceId = "upload-layer"

    selectGeoFileFormat(sourceId, selectedFormat)
}

/**
 * Fonction factorisé qui, dans le cas d'un upload de fichier SIG, 
 * assure l'attribution du filtre par format à l'objet html input type=files 
 * et l'affichage du warning pour les format shp et tab
 */
var selectGeoFileFormat = async function (sourceId, selectedFormat) {
    //On masque les alertes
    document.getElementById(sourceId + "-format-shp-warning").classList.add("hide")
    document.getElementById(sourceId + "-format-tab-warning").classList.add("hide")

    document.getElementById("form-group-" + sourceId + "-select-layer-if-multiple").classList.add("hide")
    document.getElementById("form-" + sourceId + "-select-layer-if-multiple").innerHTML = ""

    // En fonction du format on affiche l'alerte associé
    if (selectedFormat == '') {
        document.getElementById("form-" + sourceId + "-files").setAttribute("accept", null)
    }
    if (selectedFormat == 'shp') {
        document.getElementById(sourceId + "-format-shp-warning").classList.remove("hide")
        document.getElementById("form-" + sourceId + "-files").setAttribute("accept", ".shp, .prj, .dbf, .shx")
    }
    if (selectedFormat == 'tab') {
        document.getElementById(sourceId + "-format-tab-warning").classList.remove("hide")
        document.getElementById("form-" + sourceId + "-files").setAttribute("accept", ".tab, .dat, .id, .map")
    }
    if (selectedFormat == 'geojson') {
        document.getElementById("form-" + sourceId + "-files").setAttribute("accept", ".geojson, .json")
    }
    if (selectedFormat == 'gpkg') {
        document.getElementById("form-" + sourceId + "-files").setAttribute("accept", ".gpkg")

        // Dans le cas d'uin gpkg, si le fichier est déjà indiqué alors on affiche la liste des couches
        const file = document.getElementById("form-" + sourceId + "-files").files[0]
        if (file) {
            layerList = await getLayerListFromGPKGFile(file)
            if (layerList) {
                const selectTarget = document.getElementById("form-" + sourceId + "-select-layer-if-multiple")
                layerListToSelectForGPKG(layerList, selectTarget)
                document.getElementById("form-group-" + sourceId + "-select-layer-if-multiple").classList.remove("hide")
            }
        }
    }
    if (selectedFormat == 'gpx') {
        document.getElementById("form-" + sourceId + "-files").setAttribute("accept", ".gpx")

        // Dans le cas d'uin gpx, si le fichier est déjà indiqué alors on affiche la liste des couches
        const file = document.getElementById("form-" + sourceId + "-files").files[0]
        if (file) {
            getLayerListFromGPXFile(file,).then(layerList => {
                if (layerList) {
                    const selectTarget = document.getElementById("form-" + sourceId + "-select-layer-if-multiple")
                    layerListToSelectForGPX(layerList, selectTarget)
                    document.getElementById("form-group-" + sourceId + "-select-layer-if-multiple").classList.remove("hide")
                }
            }).catch(error => {
                console.error("Erreur dans la lecture du GPX", error);
            });
        }
    }
    if (selectedFormat == 'kmz') {
        document.getElementById("form-" + sourceId + "-files").setAttribute("accept", ".kml, .kmz")
    }
}


/**
 * Amélioration apparence input type=files
 */
document.getElementById("form-upload-layer-files-btn").onclick = function () {
    document.getElementById("form-upload-layer-files").click()
}

/**
 * Lister le nom des fichiers sélectionnés
 */
document.getElementById("form-upload-layer-files").onchange = function (e) {
    var divfilelist = document.getElementById("form-upload-layer-file-list")
    divfilelist.innerHTML = ''
    for (var i = 0; i < this.files.length; i++) {
        var li = document.createElement('li')
        li.innerHTML = this.files[i].name
        divfilelist.appendChild(li)
    }
}

/**
 * Gestion de l'ajout d'une couche importé (ou à uploader)
 */
var addImportedLayer = function () {

    // On bloque le bouton "ajouter" et on lance le spinner
    document.getElementById("add-layer-submit").disabled = true
    document.getElementById('loading-spinner').style.display = 'inline-block'

    // On récupère l'onglet actif (upload ou données importé)
    active_nav = document.getElementById("import-layer-tab").querySelector('button.active')

    /* gestion différenciée en fonction de l'onglet actif */
    switch (active_nav.getAttribute('id')) {
        case 'upload-layer-tab':
            uploadLayer()
            break
        case 'my-uploaded-layers-tab':
            /* Récupération de l'identifiant de la couche sélectionnée */
            selected_layer = document.getElementById("my_imported_layer_list").querySelector('.active')

            addImportedLayerToMap(selected_layer.getAttribute("imported-layer-id"))
            break
    }
}

/**
 * Upload d'une couche 
 */
var uploadLayer = function () {

    //Contrôle du bon renseignement du formulaire
    if (checkUploadForm()) {
        // envois des données du formulaire à l'API
        (postUploadFrom()).then(data => {
            addImportedLayerToMap(data)
        })
    } else {
        document.getElementById("add-layer-submit").disabled = false
        document.getElementById('loading-spinner').style.display = 'none'
    }
}

/* 
 * Fonction générique permettant de lister dans un select 
 * les couches inclus dans un fichier
 */
var listLayerInMultiLayerFile = async function (file, sourceId) {

    document.getElementById("form-group-" + sourceId + "-select-layer-if-multiple").classList.add("hide")
    document.getElementById("form-" + sourceId + "-select-layer-if-multiple").innerHTML = ""

    const selectTarget = document.getElementById("form-" + sourceId + "-select-layer-if-multiple")

    if (document.getElementById("form-" + sourceId + "-select-format").value == 'gpkg') {
        //const file = e.target.files[0]

        layerList = await getLayerListFromGPKGFile(file)
        if (layerList) {
            layerListToSelectForGPKG(layerList, selectTarget)
            document.getElementById("form-group-" + sourceId + "-select-layer-if-multiple").classList.remove("hide")
        }
    }

    if (document.getElementById("form-" + sourceId + "-select-format").value == 'gpx') {
        //const file = e.target.files[0]

        getLayerListFromGPXFile(file).then(layerList => {
            if (layerList) {
                layerListToSelectForGPX(layerList, selectTarget)
                document.getElementById("form-group-" + sourceId + "-select-layer-if-multiple").classList.remove("hide")
            }
        }).catch(error => {
            console.error("Erreur dans la lecture du GPX", error);
        });

    }
}

/* 
 * Fonction permettant de lister les couches inclues dans un GPKG ou d'un GPX
 * Affichage de la liste à l'utilisateur afin qu'il en fasse la sélection
 */
document.getElementById('form-upload-layer-files').addEventListener('change', e => {
    listLayerInMultiLayerFile(e.target.files[0], "upload-layer")
})


/* Affiche dans un select la liste des couches présente dans un GPKG */
var getLayerListFromGPKGFile = async function (file) {
    const buffer = await file.arrayBuffer();

    sqljs_config = {
        locateFile: filename => `./static/lib/sql.js-1.13.0/${filename}`
    }

    const SQL = await initSqlJs(sqljs_config)
    const db = new SQL.Database(new Uint8Array(buffer))

    const res = db.exec("SELECT table_name FROM gpkg_contents");

    if (res.length > 0) {
        return res[0]
    } else {
        return null
    }
}

var layerListToSelectForGPKG = function (layerList, selectTarget) {
    for (let i = 0; i < layerList.values.length; i++) {
        const [name] = layerList.values[i]

        // Créer une nouvelle option
        var option = document.createElement('option')
        option.value = name
        option.text = name

        // Ajouter l'option au select
        selectTarget.appendChild(option)
    }
}

/* Affiche dans un select la liste des couches présente dans un GPX */
var getLayerListFromGPXFile = function (file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = function (e) {
            try {
                const parser = new DOMParser();
                const xmlDoc = parser.parseFromString(e.target.result, "application/xml");

                const parseError = xmlDoc.getElementsByTagName("parsererror");
                if (parseError.length == 0) {
                    const res = {
                        waypoints: xmlDoc.getElementsByTagName("wpt").length,
                        routes: xmlDoc.getElementsByTagName("rte").length,
                        route_points: xmlDoc.getElementsByTagName("rtept").length,
                        tracks: xmlDoc.getElementsByTagName("trk").length,
                        //track_segments: xmlDoc.getElementsByTagName("trkseg").length,
                        track_points: xmlDoc.getElementsByTagName("trkpt").length
                    };

                    resolve(res); // on renvoie les données ici
                } else {
                    resolve(null)
                }
            } catch (err) {
                reject(err);
            }
        };

        reader.onerror = function (e) {
            reject(e);
        };

        reader.readAsText(file);
    });
};

/*var getLayerListFromGPXFile = function (file) {
    const reader = new FileReader();

    reader.onload = function (e) {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(e.target.result, "application/xml");

        const res = {
            waypoints: xmlDoc.getElementsByTagName("wpt").length,
            routes: xmlDoc.getElementsByTagName("rte").length,
            route_points: xmlDoc.getElementsByTagName("rtept").length,
            tracks: xmlDoc.getElementsByTagName("trk").length,
            track_segments: xmlDoc.getElementsByTagName("trkseg").length,
            track_points: xmlDoc.getElementsByTagName("trkpt").length
        }

        return res
    }

    reader.readAsText(file)
}*/

var layerListToSelectForGPX = function (layerList, selectTarget) {
    for (const [type, count] of Object.entries(layerList)) {

        if (count > 0) {
            var option = document.createElement('option')
            option.value = type
            option.text = type.replace(/_/g, ' ') + " (" + count + ")"

            // Ajouter l'option au select
            selectTarget.appendChild(option)
        }
    }
}

/**
 * Vérification de la conformité du formulaire d'uplaod d'une couche
 */
var checkUploadForm = function () {
    var form = document.getElementById("form-upload-layer")

    var formIsValid = true

    // Vérification que le format du fichier est renseigné
    form_field = form.querySelector("#form-upload-layer-select-format")
    form_field.parentNode.querySelector("label").style.color = "#000"
    if (!checkRequired(form_field.value)) {
        form_field.parentNode.querySelector("label").style.color = "#f00"
        formIsValid = false
    }

    form_field = form.querySelector("#form-upload-layer-data-name")
    form_field.parentNode.querySelector("label").style.color = "#000"
    if (!checkRequired(form_field.value)) {
        form_field.parentNode.querySelector("label").style.color = "#f00"
        formIsValid = false
    }

    form_field = form.querySelector("#form-upload-layer-files")
    form_field.parentNode.querySelector("label").style.color = "#000"
    if (!checkRequired(form_field.value)) {
        form_field.parentNode.querySelector("label").style.color = "#f00"
        formIsValid = false
    }

    file_format = form.querySelector("#form-upload-layer-select-format").value
    if (["gpx", "gpkg"].includes(file_format)) {
        form_field = form.querySelector("#form-upload-layer-select-layer-if-multiple")
        form_field.parentNode.querySelector("label").style.color = "#000"
        if (!checkRequired(form_field.value)) {
            form_field.parentNode.querySelector("label").style.color = "#f00"
            formIsValid = false
        }
    }

    return formIsValid
}

/**
 * upload du fichier
 */
var postUploadFrom = function () {
    var formdata = buildImportLayerFormData()

    return fetch(APP_URL + "/api/upload_geodata", {
        method: "POST",
        signal: signal,
        credentials: "same-origin",
        body: formdata
    })
        .then(res => {
            if (res.status == 400) {
                res.json().then(err => {
                    apiCallErrorCatcher("error", JSON.stringify(err.message[0]))
                })
            } else if (res.status != 200) {
                // En envoi l"erreur dans le catch
                throw res;
            } else {
                return res.json()
            }
        }).catch(error => {
            console.log("Erreur lors de l'import d'une couche de données !!!")
            console.log(error)

            layer_submit_button.disabled = false
            document.getElementById('loading-spinner').style.display = 'none'
        })
}

/**
 * Sérialisation des données du formulaire
 */
var buildImportLayerFormData = function () {

    var formdata = new FormData()

    // Récupration du format
    formdata.append("format", document.getElementById("form-upload-layer-select-format").value)

    // Récupération de la projection du fichier source
    //formdata.append("proj", document.getElementById("form-upload-layer-select-proj").value)

    // Récupération du nom de la couche
    formdata.append("layername", document.getElementById("form-upload-layer-data-name").value)

    // Récupération des fichiers
    for (var i = 0; i < document.getElementById("form-upload-layer-files").files.length; i++) {
        formdata.append("files[]", document.getElementById("form-upload-layer-files").files[i])
    }

    formdata.append("layer_in_file", document.getElementById("form-upload-layer-select-layer-if-multiple").value)

    return formdata
}

/**
 * Ajout sur la carte d'une couche précédement uploadé 
 */
var addImportedLayerToMap = async importedLayerId => {

    controller = new AbortController;
    signal = controller.signal;

    return fetch(APP_URL + "/api/imported_layer/" + importedLayerId, {
        method: "GET",
        signal: signal,
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        credentials: "same-origin"
    })
        .then(res => {
            if (res.status != 200) {
                throw res;
            } else {
                return res.json()
            }
        }).then(data => {
            layer = addGeojsonLayer(data, "importedLayer")
            addLayerModal.hide()
            layer_submit_button.disabled = false
            document.getElementById('loading-spinner').style.display = 'none'

            return layer
        })
        .catch(error => {
            console.log(error)
            layer_submit_button.disabled = false
            document.getElementById('loading-spinner').style.display = 'none'
            layer_submit_button.disabled = false
            document.getElementById('loading-spinner').style.display = 'none'

            if (error.message) {
                default_message = "Demande de données annulée"
            } else {
                default_message = "Erreur lors de la récupération de la couche de données"
            }
            apiCallErrorCatcher("error", default_message)
        })
}

/********************************************
 * GESTION DE L'AJOUT D'UNE COUCHE DE DESSIN
 ********************************************/
var buildMAddDrawingLayerContent = function () {
    document.getElementById("form-drawing-layer-name").value = ''
}

var addDrawingLayer = function () {
    let layer_label = document.getElementById("form-drawing-layer-name").value

    addDrawingLayerOnMap(layer_label, true)

    addLayerModal.hide()
}