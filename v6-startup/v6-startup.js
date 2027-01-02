/* =========================================
   V6 STARTUP
   Health Dial + Garage + Stable Automation
   ========================================= */
/* =========================================
   V6 COMBAT — END GRAPPLE CONTEXT MENU
   ========================================= */

Hooks.on(
  "getCombatTrackerContextOptions",
  (app, menuItems) => {

    const getCombatant = li =>
      app.viewed?.combatants.get(
        li.dataset.combatantId
      );

    menuItems.push({

      label: "End Grapple",

      icon: "fa-solid fa-link-slash",

      visible: li =>
        game.user.isGM &&
        Boolean(
          getCombatant(li)?.getFlag(
            "world", "v6Grapple"
          )
        ),

      onClick: async (event, li) => {

        const combatant = getCombatant(li);
        const combat = app.viewed;

        if (!game.user.isGM || !combatant || !combat) return;

        const relationship =
          combatant.getFlag("world", "v6Grapple");

        if (!relationship) return;

        const partner =
          combat.combatants.get(relationship.partnerId);

        const partnerRelationship =
          partner?.getFlag("world", "v6Grapple");

        if (
          !partner ||
          partnerRelationship?.partnerId !== combatant.id
        ) {
          ui.notifications.warn(
            "GRAPPLE — Relationship mismatch."
          );
          return;
        }
        /* V6 GRAPPLE — DELIBERATE RELEASE MARKER */

        const resistanceMessage =
          game.messages.get(
            relationship.resistanceMessageId
          );

        if (resistanceMessage) {
          await resistanceMessage.update({
            flags: {
              world: {
                v6GrappleEnded: true,
                v6GrappleCorrection:
                  new foundry.data.operators.ForcedDeletion()
              }
            }
          });
        }
		  
        await combat.updateEmbeddedDocuments(
          "Combatant",
          [combatant, partner].map(c => ({
            _id: c.id,
            flags: {
              world: {
                v6Grapple:
                  new foundry.data.operators.ForcedDeletion()
              }
            }
          }))
        );

        ui.notifications.info(
          `GRAPPLE ENDED — ${combatant.name} / ${partner.name}`
        );

        console.log("V6 END GRAPPLE — SORK");
      }

    });
  }
);

Hooks.once("ready", async () => {

  console.log("V6 STARTUP — SORK");
	  /* =========================================
     V6 ROLL ENGINE — AUTO INITIALIZATION
     ========================================= */

  try {
    const rollEngine = game.macros.getName("V6 Roll Engine");

    if (rollEngine) {
      await rollEngine.execute({
        initializeOnly: true
      });

      if (globalThis.v6EngineListenerInstalled) {
        console.log("V6 ROLL ENGINE — SORK");
      } else {
        console.warn("V6 ROLL ENGINE — NOT INITIALIZED");
      }
    } else {
      console.warn("V6 ROLL ENGINE — MACRO NOT FOUND");
    }
  } catch (error) {
    console.error("V6 ROLL ENGINE — STARTUP ERROR", error);
  }
	  /* =========================================
     V6 CSB CROSS-WINDOW COMPATIBILITY PATCH
     Fix TemplateSystem.isModified in detached
     browser windows.
     ========================================= */

  function v6PatchCsbCrossWindowIsModified() {

    const candidates = [
      ...game.actors,
      ...game.items
    ];

    const templateSystem =
      candidates
        .map(entity => entity?.templateSystem)
        .find(system => {

          if (!system) return false;

          const prototype =
            Object.getPrototypeOf(system);

          const descriptor =
            Object.getOwnPropertyDescriptor(
              prototype,
              "isModified"
            );

          return Boolean(
            descriptor?.set
          );
        });

    if (!templateSystem) {

      console.warn(
        "V6 CSB PATCH: TemplateSystem not found."
      );

      return;
    }


    const prototype =
      Object.getPrototypeOf(templateSystem);


    if (
      prototype._v6CrossWindowIsModifiedPatched === true
    ) return;


    const descriptor =
      Object.getOwnPropertyDescriptor(
        prototype,
        "isModified"
      );

    if (!descriptor?.set) {

      console.warn(
        "V6 CSB PATCH: isModified setter not found."
      );

      return;
    }


    Object.defineProperty(
      prototype,
      "isModified",
      {
        ...descriptor,

        set(modificationFlag) {

          /*
           * Preserve CSB's normal behavior.
           */
          this._modificationFlag =
            modificationFlag;


          const sheet =
            this.entity?.sheet;

          const sheetElement =
            sheet?.element;


          /*
           * ApplicationV2 / native DOM path.
           *
           * querySelector works even when the
           * HTMLElement belongs to another
           * browser window.
           */
          const title =
            sheetElement?.querySelector?.(
              ".window-title"
            );

          if (title) {

            const cache =
              [...title.children];

            title.textContent =
              sheet?.title ?? "";

            title.append(...cache);

            return;
          }


          /*
           * Legacy / jQuery fallback.
           */
          const jqueryTitle =
            sheetElement?.find?.(
              ".window-title"
            );

          if (jqueryTitle?.length) {

            const cache =
              jqueryTitle.children();

            jqueryTitle
              .text(sheet?.title ?? "")
              .append(cache);
          }
        }
      }
    );


    Object.defineProperty(
      prototype,
      "_v6CrossWindowIsModifiedPatched",
      {
        value: true,
        configurable: true
      }
    );


    console.log(
      "V6 CSB CROSS-WINDOW PATCH — SORK"
    );
  }


  v6PatchCsbCrossWindowIsModified();
/* =========================================
   V6 APPLICATION ROOTS
   Main Foundry + detached browser windows
   ========================================= */

function v6GetApplicationRoots() {

  return [
    ...foundry.applications.api.ApplicationV2.instances()
  ]
    .map(app => app.element)
    .filter(root =>
      root &&
      typeof root.querySelector === "function"
    );
}
	/* =========================================
   V6 KILL NATIVE CSB ACTOR CHROME
   ========================================= */

function v6KillCsbActorChrome(root) {

  if (
    !root ||
    typeof root.querySelectorAll !== "function"
  ) return;

  const selectors = [
    ".custom-system-actor-content .sheet-header .profile-img-container",
    ".custom-system-actor-content .sheet-header h1.charname"
  ];

  /*
   * Preserve native CSB template controls
   * until V6 replacement controls exist.
   */
  if (
    root.querySelector(".v6-template-controls")
  ) {
    selectors.push(
      ".custom-system-template-select",
      ".custom-system-sheet-actions"
    );
  }

  for (const selector of selectors) {

    root
      .querySelectorAll(selector)
      .forEach(element => {

        element.style.setProperty(
          "display",
          "none",
          "important"
        );

      });
  }
}
	/* =========================================
   V6 KILL NATIVE CSB ITEM CHROME
   ========================================= */

function v6KillCsbItemChrome(root, item) {

  if (
    !root ||
    typeof root.querySelectorAll !== "function"
  ) return;

  const selectors = [
    ".custom-system-item-content .sheet-header .profile-img-container",
    ".custom-system-item-content .sheet-header h1.charname"
  ];

  /*
   * Once an Item has a template, hide CSB's
   * native template controls and use our V6 proxy.
   *
   * Brand-new Items need the native controls
   * temporarily so a template can be selected.
   */
  if (
  root.querySelector(
    ".v6-template-controls"
  )
) {

  selectors.push(
    ".custom-system-template-select",
    ".custom-system-sheet-actions"
  );
}

  for (const selector of selectors) {

    root
      .querySelectorAll(selector)
      .forEach(element => {

        element.style.setProperty(
          "display",
          "none",
          "important"
        );

      });
  }
}

Hooks.on(
  "renderApplicationV2",
  app => {

    const item =
      app?.item ??
      app?.document;

    if (
      !item ||
      item.documentName !== "Item"
    ) return;

    v6KillCsbItemChrome(
  app.element,
  item
);
  }
);
	/* =========================================
   V6 CHILD SHEET — REAL DETACH BUTTON
   ========================================= */

function v6InstallDetachButton(app) {

  const root =
    app?.element;

  if (
    !root ||
    typeof root.querySelector !== "function"
  ) return;

  const header =
    root.querySelector(
      ".window-header"
    );

  if (!header) return;

  if (
    header.querySelector(
      ".v6-real-detach"
    )
  ) return;

  const doc =
    root.ownerDocument;

  const button =
    doc.createElement("button");

  button.type = "button";

  button.classList.add(
    "v6-real-detach"
  );

  button.title =
    "Pop Out Sheet";

  button.innerHTML =
    '<i class="fa-solid fa-up-right-from-square"></i>';

  button.style.flex =
    "0 0 auto";

  button.onpointerdown = event => {

    event.preventDefault();
    event.stopPropagation();

    /*
     * It is no longer deliberately being
     * hosted as another sheet's child.
     */
    app._v6RenderAsChild = false;

    void app
      .detachWindow()
      .catch(error => {

        console.warn(
          "V6 CHILD DETACH FAILED:",
          error
        );

      });
  };

  const closeButton =
    header.querySelector(
      '[data-action="close"]'
    );

  if (closeButton) {
    closeButton.before(button);
  } else {
    header.appendChild(button);
  }
}
	/* =========================================
   V6 CUSTOM TEMPLATE CONTROLS
   Bottom-of-sheet CSB template proxy
   ========================================= */

function v6InstallTemplateControls(app) {

  const root =
    app?.element;

  const entity =
  app?.actor ??
  app?.item ??
  app?.document;

if (
  !root ||
  !entity ||
  !["Actor", "Item"].includes(entity.documentName) ||
  typeof root.querySelector !== "function"
) return;

  if (
    root.querySelector(".v6-template-controls")
  ) return;

  const editControl =
    root.querySelector(
      '[data-key="WeaponEdit"]'
    );

  if (!editControl) return;

  const editCheckbox =
    editControl.querySelector(
      'input[name="system.props.WeaponEdit"]'
    );

  if (!editCheckbox) return;

  /*
   * CSB's real hidden controls.
   * We leave them in the DOM and use them
   * as the actual template engine.
   */

  const nativeTemplateArea =
    root.querySelector(
      ".custom-system-template-select"
    );

  const nativeTemplateSelect =
    nativeTemplateArea?.querySelector(
      "select"
    );

  const nativeActions =
    root.querySelector(
      ".custom-system-sheet-actions"
    );

  if (
    !nativeTemplateSelect ||
    !nativeActions
  ) {
    console.warn(
      "V6 TEMPLATE CONTROLS: Native CSB controls not found.",
      entity.name
    );

    return;
  }

  const nativeUpdateControl =
    nativeActions.querySelector(
      'button, a'
    );

  if (!nativeUpdateControl) {

    console.warn(
      "V6 TEMPLATE CONTROLS: CSB update control not found.",
      entity.name
    );

    return;
  }


  const doc =
    root.ownerDocument;

  const controls =
    doc.createElement("div");

  controls.classList.add(
    "v6-template-controls"
  );

  controls.style.display = "none";
  controls.style.alignItems = "center";
  controls.style.justifyContent = "flex-end";
  controls.style.gap = "6px";
  controls.style.marginRight = "6px";


  /* -------------------------
     CUSTOM TEMPLATE DROPDOWN
     ------------------------- */

  const select =
    doc.createElement("select");

  select.classList.add(
    "v6-template-select"
  );

	select.style.width = "180px";
	select.style.flex = "0 0 180px";
  /*
   * Copy CSB's current options exactly.
   */
  for (
    const nativeOption
    of nativeTemplateSelect.options
  ) {

    const option =
      doc.createElement("option");

    option.value =
      nativeOption.value;

    option.textContent =
      nativeOption.textContent;

    option.disabled =
      nativeOption.disabled;

    select.appendChild(option);
  }

  select.value =
    nativeTemplateSelect.value;


  select.addEventListener(
    "change",
    event => {

      nativeTemplateSelect.value =
        event.currentTarget.value;

      /*
       * Let CSB process its own template
       * selection normally.
       */
      nativeTemplateSelect.dispatchEvent(
        new root.ownerDocument.defaultView.Event(
          "change",
          {
            bubbles: true
          }
        )
      );

    }
  );


  /* -------------------------
     CUSTOM UPDATE BUTTON
     ------------------------- */

  const updateButton =
    doc.createElement("button");

  updateButton.type = "button";

  updateButton.classList.add(
    "v6-template-update"
  );

  updateButton.title =
    "Update sheet from selected template";

  updateButton.innerHTML =
    '<i class="fa-solid fa-arrows-rotate"></i>';

  updateButton.addEventListener(
    "click",
    event => {

      event.preventDefault();
      event.stopPropagation();

      /*
       * First synchronize the selected value
       * with CSB's hidden native selector.
       */
      nativeTemplateSelect.value =
        select.value;

      nativeTemplateSelect.dispatchEvent(
        new root.ownerDocument.defaultView.Event(
          "change",
          {
            bubbles: true
          }
        )
      );

      /*
       * Then use CSB's own Apply / Reload control.
       */
      nativeUpdateControl.click();

    }
  );


  controls.appendChild(select);
  controls.appendChild(updateButton);


  /*
   * Put our controls immediately before the
   * existing Edit Mode wrench / lock.
   */
  editControl.insertAdjacentElement(
    "beforebegin",
    controls
  );


  function refreshVisibility() {

    const editing =
      editCheckbox.checked === true;

    controls.style.display =
      editing
        ? "flex"
        : "none";

    /*
     * Keep our dropdown synchronized if CSB
     * changes the current template elsewhere.
     */
    if (
      select.value !==
      nativeTemplateSelect.value
    ) {

      select.value =
        nativeTemplateSelect.value;
    }
  }


  editCheckbox.addEventListener(
    "change",
    refreshVisibility
  );

  refreshVisibility();

/*
 * Our replacement controls now exist,
 * so hide CSB's native Item controls.
 */
v6KillCsbItemChrome(
  root,
  entity
);
}


/*
 * Install on every Actor-sheet render.
 */
Hooks.on(
  "renderApplicationV2",
  app => {

    const entity =
      app?.actor ??
      app?.item ??
      app?.document;

    if (
      !entity ||
      !["Actor", "Item"].includes(entity.documentName)
    ) return;

    v6InstallTemplateControls(app);

  }
);
	/* =========================================
   V6 SHEET PHOTO PICKER
   Character / Vehicle / Beast
   ========================================= */

function v6ArmSheetPhotoPicker(app) {

  const root =
    app?.element;

  const actor =
    app?.actor ??
    app?.document;

  if (
    !root ||
    !actor ||
    actor.documentName !== "Actor"
  ) return;

  if (
    root.dataset.v6PhotoPickerArmed === "true"
  ) return;

  root.dataset.v6PhotoPickerArmed = "true";

  root.addEventListener(
    "click",
    async event => {

      const photo =
        event.target?.closest?.(
          '[data-key="Pic"], [data-key="VPic"]'
        );

      if (
        !photo ||
        !root.contains(photo)
      ) return;

      event.preventDefault();
event.stopPropagation();
event.stopImmediatePropagation();

if (event.shiftKey) {

  await v6OpenPhotoFramingDialog(app);

  return;
}

const key =
  photo.dataset.key;

      const current =
        String(
          actor.system?.props?.[key] ?? ""
        );

      const picker =
        new foundry.applications.apps.FilePicker({
          type: "image",
          current,

          callback: async path => {

            if (!path) return;

            await actor.update({
              [`system.props.${key}`]: path
            });
          }
        });

      if (
  typeof app.renderChild === "function"
) {

  await app.renderChild(
    picker,
    {
      force: true
    }
  );

  /*
   * Foundry v14 registers FilePicker as the
   * Actor sheet's child, but still inserts its
   * element into the main Foundry document.
   *
   * Move the already-rendered picker into the
   * Actor sheet's actual document.
   */
  const targetDocument =
    root.ownerDocument;

  const pickerElement =
    picker.element;

  if (
    pickerElement &&
    pickerElement.ownerDocument !== targetDocument
  ) {

    targetDocument.body.appendChild(
      targetDocument.adoptNode(
        pickerElement
      )
    );

    picker.setPosition();
  }

} else {

  await picker.render({
    force: true
  });
}
    },
    true
  );
}
	/* =========================================
   V6 PHOTO FRAMING — PLAYER EDITOR
   Shift+click portrait
   ========================================= */

async function v6OpenPhotoFramingDialog(app) {

  const root =
    app?.element;

  const actor =
    app?.actor ??
    app?.document;

  if (
    !root ||
    !actor ||
    actor.documentName !== "Actor"
  ) return;

  const photo =
    root.querySelector(
      '[data-key="Pic"], [data-key="VPic"]'
    );

  const image =
    photo?.querySelector("img");

  if (!image) return;


  const originalZoom =
    Number(
      actor.getFlag(
        "world",
        "v6PhotoZoom"
      ) ?? 1
    );

  const originalX =
    Number(
      actor.getFlag(
        "world",
        "v6PhotoX"
      ) ?? 0
    );

  const originalY =
    Number(
      actor.getFlag(
        "world",
        "v6PhotoY"
      ) ?? 0
    );


  let previewZoom =
    originalZoom;

  let previewX =
    originalX;

  let previewY =
    originalY;

  let committed =
    false;
	root.dataset.v6PhotoEditorOpen =
  "true";

  const applyPreview = () => {

    image.style.setProperty(
      "transform",
      `translate(${previewX}px, ${previewY}px) scale(${previewZoom})`,
      "important"
    );
  };


  const dialog =
    await v6RenderDialogFromSheet(
      root,
      {

        window: {
          title:
            `${actor.name}: Adjust Photo`
        },

        content: `
          <div
            style="
              padding:12px;
              min-width:300px;
            "
          >

            <div style="margin-bottom:14px;">
              <label>
                <strong>Zoom:</strong>
                <span id="v6-photo-zoom-value">
                  ${previewZoom.toFixed(2)}
                </span>
              </label>

              <input
                id="v6-photo-zoom"
                type="range"
                min="1"
                max="3"
                step="0.05"
                value="${previewZoom}"
                style="width:100%;"
              >
            </div>


            <div style="margin-bottom:14px;">
              <label>
                <strong>Left / Right:</strong>
                <span id="v6-photo-x-value">
                  ${previewX}
                </span>
              </label>

              <input
                id="v6-photo-x"
                type="range"
                min="-100"
                max="100"
                step="1"
                value="${previewX}"
                style="width:100%;"
              >
            </div>


            <div style="margin-bottom:14px;">
              <label>
                <strong>Up / Down:</strong>
                <span id="v6-photo-y-value">
                  ${previewY}
                </span>
              </label>

              <input
                id="v6-photo-y"
                type="range"
                min="-100"
                max="100"
                step="1"
                value="${previewY}"
                style="width:100%;"
              >
            </div>


            <div style="text-align:center;">
              <button
                type="button"
                id="v6-photo-reset"
              >
                RESET
              </button>
            </div>

          </div>
        `,

        buttons: [
          {
            action: "save",
            label: "SAVE",
            default: true,

            callback:
              async () => {

                committed = true;

                await actor.update({
                  "flags.world.v6PhotoZoom":
                    previewZoom,

                  "flags.world.v6PhotoX":
                    previewX,

                  "flags.world.v6PhotoY":
                    previewY
                });

                delete root.dataset.v6PhotoEditorOpen;

		requestAnimationFrame(() => {
  		requestAnimationFrame(() => {
    	v6ApplyPhotoZoom(app);
  				});
			});	
              }
          },

          {
            action: "cancel",
            label: "CANCEL"
          }
        ]
      }
    );
	const dialogRoot =
  dialog.element;

const zoomInput =
  dialogRoot.querySelector(
    "#v6-photo-zoom"
  );

const xInput =
  dialogRoot.querySelector(
    "#v6-photo-x"
  );

const yInput =
  dialogRoot.querySelector(
    "#v6-photo-y"
  );

const zoomValue =
  dialogRoot.querySelector(
    "#v6-photo-zoom-value"
  );

const xValue =
  dialogRoot.querySelector(
    "#v6-photo-x-value"
  );

const yValue =
  dialogRoot.querySelector(
    "#v6-photo-y-value"
  );

const resetButton =
  dialogRoot.querySelector(
    "#v6-photo-reset"
  );


const refreshPreview = () => {

  previewZoom =
    Number(
      zoomInput?.value ?? 1
    );

  previewX =
    Number(
      xInput?.value ?? 0
    );

  previewY =
    Number(
      yInput?.value ?? 0
    );


  if (zoomValue) {
    zoomValue.textContent =
      previewZoom.toFixed(2);
  }

  if (xValue) {
    xValue.textContent =
      String(previewX);
  }

  if (yValue) {
    yValue.textContent =
      String(previewY);
  }

  applyPreview();
};


zoomInput?.addEventListener(
  "input",
  refreshPreview
);

xInput?.addEventListener(
  "input",
  refreshPreview
);

yInput?.addEventListener(
  "input",
  refreshPreview
);


if (resetButton) {

  resetButton.onclick =
    () => {

      zoomInput.value = "1";
      xInput.value = "0";
      yInput.value = "0";

      refreshPreview();
    };
}

  dialog.addEventListener(
    "close",
    () => {

		delete root.dataset.v6PhotoEditorOpen;
		
      if (committed) return;

      previewZoom =
        originalZoom;

      previewX =
        originalX;

      previewY =
        originalY;

      applyPreview();
    },
    {
      once: true
    }
  );
}
	
	/* =========================================
   V6 PHOTO FRAMING — ZOOM TEST
   ========================================= */

function v6ApplyPhotoZoom(app) {

  const root =
    app?.element;

  const actor =
    app?.actor ??
    app?.document;

  if (
    !root ||
    !actor ||
    actor.documentName !== "Actor"
  ) return;

  const applyZoom = () => {

    const photo =
      root.querySelector(
        '[data-key="Pic"], [data-key="VPic"]'
      );

    if (!photo) return;

    let image =
      photo.querySelector("img");

    if (!image) return;

    let viewport =
      image.parentElement?.classList?.contains(
        "v6-photo-viewport"
      )
        ? image.parentElement
        : null;

    /*
     * CSB does not provide a usable clipping box
     * around the portrait, so create our own.
     */
    if (!viewport) {

      const width =
        image.offsetWidth ||
        120;

      const height =
        image.offsetHeight ||
        157;

      viewport =
        root.ownerDocument.createElement("div");

      viewport.classList.add(
        "v6-photo-viewport"
      );

      viewport.style.setProperty(
        "width",
        `${width}px`,
        "important"
      );

      viewport.style.setProperty(
        "height",
        `${height}px`,
        "important"
      );

      viewport.style.setProperty(
        "overflow",
        "hidden",
        "important"
      );

      viewport.style.setProperty(
        "position",
        "relative",
        "important"
      );

      viewport.style.setProperty(
        "display",
        "inline-block",
        "important"
      );

      viewport.style.setProperty(
        "vertical-align",
        "top",
        "important"
      );

      image.before(viewport);

      viewport.appendChild(image);

      image.style.setProperty(
        "position",
        "absolute",
        "important"
      );

      image.style.setProperty(
        "left",
        "0",
        "important"
      );

      image.style.setProperty(
        "top",
        "0",
        "important"
      );

      image.style.setProperty(
        "width",
        "100%",
        "important"
      );

      image.style.setProperty(
        "height",
        "100%",
        "important"
      );

	  image.style.setProperty(
  		"object-fit",
  		"cover",
  		"important"
	  );	
      image.style.setProperty(
        "max-width",
        "none",
        "important"
      );

      image.style.setProperty(
        "max-height",
        "none",
        "important"
      );
    }

    const zoom =
  Number(
    actor.getFlag(
      "world",
      "v6PhotoZoom"
    ) ?? 1
  );

const photoX =
  Number(
    actor.getFlag(
      "world",
      "v6PhotoX"
    ) ?? 0
  );

const photoY =
  Number(
    actor.getFlag(
      "world",
      "v6PhotoY"
    ) ?? 0
  );

const expectedTransform =
  `translate(${photoX}px, ${photoY}px) scale(${zoom})`;
	  
image.style.setProperty(
  "transform-origin",
  "50% 50%",
  "important"
);

if (
  root.dataset.v6PhotoEditorOpen === "true"
) return;	  

if (
  image.style.transform !==
  expectedTransform
) {
  image.style.setProperty(
    "transform",
    expectedTransform,
    "important"
  );
}
  };

  applyZoom();

  if (root._v6PhotoZoomObserver) {
    return;
  }

  const observer =
    new MutationObserver(() => {
      applyZoom();
    });

  observer.observe(
    root,
    {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "style",
        "src"
      ]
    }
  );

  root._v6PhotoZoomObserver =
    observer;
}
     /* =========================================
     CHARACTER SHEET SIZE
     ========================================= */

 function v6SetCharacterSheetSize() {
  const sheetTemplates = [
    game.actors.getName("Character"),
    game.actors.getName("Vehicle"),
    game.actors.getName("Beast")
  ].filter(Boolean);

  if (sheetTemplates.length === 0) return;

  const templateIds = new Set(
    sheetTemplates.map(template => template.id)
  );

  for (const app of foundry.applications.api.ApplicationV2.instances()) {
    const sheet = app.element;

    if (
  !sheet ||
  typeof sheet.querySelector !== "function" ||
  typeof sheet.getBoundingClientRect !== "function"
) continue;

const currentWidth =
  Math.round(sheet.getBoundingClientRect().width);

const currentHeight =
  Math.round(sheet.getBoundingClientRect().height);

if (
  currentWidth === 762 &&
  currentHeight === 778
) continue;

    const actorId =
      sheet.id?.replace("CharacterSheetV2-Actor-", "");

    const actor = game.actors.get(actorId);

    if (
      !actor ||
      !templateIds.has(actor.system?.template)
    ) continue;

    app.setPosition({
      width: 762,
      height: 778
    });

    sheet.dataset.v6CharacterSizeSet = "true";
  }
}

  globalThis.v6CharacterSizeObserver =
    new MutationObserver(() => {
      v6SetCharacterSheetSize();
    });

  globalThis.v6CharacterSizeObserver.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );

  v6SetCharacterSheetSize();
   
/* =========================================
   CUSTOM SKILL TAPE — TEST #1
   ========================================= */

function v6RefreshCustomSkillTape1() {
  const sheets =
  v6GetApplicationRoots();

  for (const sheet of sheets) {
    const button =
      sheet.querySelector(
        ".v6-custom-skill-1 > a.custom-system-rollable"
      );

    if (!button) continue;

    const actor = game.actors.find(a =>
      sheet.id?.includes(a.id)
    );

    if (!actor) continue;

    const customName =
  String(
    actor.system?.props?.CustomName1 ?? ""
  ).trim();

    if (customName) {
  button.dataset.v6CustomName = customName;
} else {
  delete button.dataset.v6CustomName;
}

    button.title =
      `${customName} — Shift+click to rename`;
  }
}

if (globalThis.v6CustomTapeObserver) {
  globalThis.v6CustomTapeObserver.disconnect();
}

globalThis.v6CustomTapeObserver =
  new MutationObserver(() => {
  v6RefreshCustomSkillTape1();
  v6RefreshRemainingCustomSkillTapes();
});

globalThis.v6CustomTapeObserver.observe(
  document.body,
  {
    childList: true,
    subtree: true
  }
);


   v6RefreshCustomSkillTape1();

function v6RefreshRemainingCustomSkillTapes() {
  const sheets =
  v6GetApplicationRoots();

  const customSkills = [
    {
      selector: ".v6-custom-skill-2 > a.custom-system-rollable",
      nameKey: "CustomName2"
    },
    {
      selector: ".v6-custom-skill-3 > a.custom-system-rollable",
      nameKey: "CustomName3"
    },
    {
      selector: ".v6-custom-skill-4 > a.custom-system-rollable",
      nameKey: "CustomName4"
    }
  ];

  for (const sheet of sheets) {
    const actor = game.actors.find(a =>
      sheet.id?.includes(a.id)
    );

    if (!actor) continue;

    for (const customSkill of customSkills) {
      const button =
        sheet.querySelector(customSkill.selector);

      if (!button) continue;

      const customName =
        String(
          actor.system?.props?.[customSkill.nameKey] ?? ""
        ).trim();

      if (customName) {
  		button.dataset.v6CustomName = customName;
			} else {
  		delete button.dataset.v6CustomName;
			}

      button.title =
        customName
          ? `${customName} — Shift+click to rename`
          : "Shift+click to rename";
    }
  }
}

v6RefreshRemainingCustomSkillTapes();

  /* =========================================
     HEALTH DIAL
     ========================================= */
  /* =========================================
     HEALTH DIAL
     ========================================= */

  globalThis.v6HealthDialObservers = new Map();

function v6SetHealthNeedle(
  sheet,
  actor,
  needleSelector = ".v6-health-dial-needle img"
) {
  const props = actor?.system?.props;
  if (!props) return;

  const health = Number(props.Health ?? 0);

  let maxHealth = Number(props.MAXHEALTH ?? 0);

  // Vehicles do not use MAXHEALTH.
  // Vehicle Health = (Muscle + Toughness) × HMULT.
  if (maxHealth <= 0) {
    maxHealth =
      (Number(props.Muscle ?? 0) +
       Number(props.Toughness ?? 0)) *
      Number(props.HMULT ?? 0);
  }

  if (maxHealth <= 0) return;

  const needle =
    sheet.querySelector(needleSelector);

  if (!needle) return;

  const ratio =
    Math.max(
      0,
      Math.min(1, health / maxHealth)
    );

  const targetAngle =
    -90 + (180 * ratio);

  const displayedAngleText =
    sheet.dataset.v6HealthNeedleDisplayedAngle;

  /*
   * First render:
   * place needle directly at correct position.
   */
  if (displayedAngleText === undefined) {
    needle.style.setProperty(
      "transform-origin",
      "50% 50%",
      "important"
    );

    needle.style.setProperty(
      "transition",
      "none",
      "important"
    );

    needle.style.setProperty(
      "transform",
      `rotate(${targetAngle}deg)`,
      "important"
    );

    sheet.dataset.v6HealthNeedleDisplayedAngle =
      String(targetAngle);

    sheet.dataset.v6HealthNeedleTargetAngle =
      String(targetAngle);

    return;
  }

  const displayedAngle =
    Number(displayedAngleText);

  const oldTargetAngle =
    Number(
      sheet.dataset.v6HealthNeedleTargetAngle ??
      displayedAngle
    );

  /*
   * New Health value:
   * create a fresh animation token.
   */
  if (
    Math.abs(oldTargetAngle - targetAngle) > 0.01
  ) {
    sheet._v6HealthNeedleToken =
      (sheet._v6HealthNeedleToken ?? 0) + 1;

    sheet.dataset.v6HealthNeedleTargetAngle =
      String(targetAngle);
  }

  const token =
    sheet._v6HealthNeedleToken ?? 0;

  needle.style.setProperty(
    "transform-origin",
    "50% 50%",
    "important"
  );

  /*
   * Force replacement needle to begin at
   * the last position actually displayed.
   */
  needle.style.setProperty(
    "transition",
    "none",
    "important"
  );

  needle.style.setProperty(
    "transform",
    `rotate(${displayedAngle}deg)`,
    "important"
  );

  void needle.offsetHeight;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {

      if (
        sheet._v6HealthNeedleToken !== token
      ) return;

      needle.style.setProperty(
        "transition",
        "transform 1400ms cubic-bezier(0.20, 0.70, 0.25, 1)",
        "important"
      );

      needle.style.setProperty(
        "transform",
        `rotate(${targetAngle}deg)`,
        "important"
      );

    });
  });

  clearTimeout(
    sheet._v6HealthNeedleTimer
  );

  /*
   * Only declare the needle "arrived"
   * after the physical sweep is finished.
   */
  sheet._v6HealthNeedleTimer =
    setTimeout(() => {

      if (
        sheet._v6HealthNeedleToken !== token
      ) return;

      sheet.dataset.v6HealthNeedleDisplayedAngle =
        String(targetAngle);

    }, 1450);
}

   function v6SetHealthOdometer(sheet, actor) {
  const props = actor?.system?.props;
  if (!props) return;

  const health = Number(props.Health ?? 0);

  let maxHealth = Number(props.MAXHEALTH ?? 0);

  // Vehicles do not use MAXHEALTH.
  // Vehicle Health = (Muscle + Toughness) × HMULT.
  if (maxHealth <= 0) {
    maxHealth =
      (Number(props.Muscle ?? 0) +
       Number(props.Toughness ?? 0)) *
      Number(props.HMULT ?? 0);
  }

  const healthDigits =
    String(Math.max(0, Math.min(999, Math.floor(health))))
      .padStart(3, "0");

  const maxDigits =
    String(Math.max(0, Math.min(999, Math.floor(maxHealth))))
      .padStart(3, "0");

  const drums = {
    health: [
      sheet.querySelector('[data-key="HEALTHODO100"]'),
      sheet.querySelector('[data-key="HEALTHODO10"]'),
      sheet.querySelector('[data-key="HEALTHODO"]')
    ],
    max: [
      sheet.querySelector('[data-key="HEALTHODO100MAX"]'),
      sheet.querySelector('[data-key="HEALTHODO10MAX"]'),
      sheet.querySelector('[data-key="HEALTHODOMAX"]')
    ]
  };

  function setDigit(drum, value) {
    if (!drum) return;

    const digit = Number(value);
    const offset = digit === 9 ? 32 : digit * -30;

    if (digit === 0) {
      drum.style.removeProperty("background-position");
    } else {
      drum.style.setProperty(
        "background-position",
        `center calc(50% + ${offset + 4}px)`,
        "important"
      );
    }
  }

  healthDigits.split("").forEach(
    (digit, index) => setDigit(drums.health[index], digit)
  );

  maxDigits.split("").forEach(
    (digit, index) => setDigit(drums.max[index], digit)
  );

              /* =========================================
     HEALTH ODOMETER — slow mechanical crawl
     ========================================= */

  const previousHealthText =
    sheet.dataset.v6DisplayedHealth ??
    sheet.dataset.v6LastHealth;

  const previousMaxHealthText =
    sheet.dataset.v6DisplayedMaxHealth ??
    sheet.dataset.v6LastMaxHealth;

  const previousHealth =
    previousHealthText === undefined
      ? health
      : Number(previousHealthText);

  const previousMaxHealth =
    previousMaxHealthText === undefined
      ? maxHealth
      : Number(previousMaxHealthText);

  function v6OdoDigits(value) {
    return String(
      Math.max(
        0,
        Math.min(
          999,
          Math.floor(Number(value) || 0)
        )
      )
    )
      .padStart(3, "0")
      .split("")
      .map(Number);
  }

  function v6OdoOffset(digit) {
    return digit === 9 ? 32 : digit * -30;
  }

  function v6OdoY(digit) {
    return `calc(50% + ${v6OdoOffset(digit) + 4}px)`;
  }

  const V6_ODO_ROLL_MS = 650;
  const V6_ODO_STEP_MS = 800;
  const V6_ODO_START_HOLD_MS = 200;

  function v6SetOdoValue(keys, value) {
    const digits = v6OdoDigits(value);

    keys.forEach((key, index) => {
      const drum =
        sheet.querySelector(`[data-key="${key}"]`);

      if (!drum) return;

      drum.style.setProperty(
        "transition",
        "none",
        "important"
      );

      drum.style.setProperty(
        "background-position-y",
        v6OdoY(digits[index]),
        "important"
      );
    });
  }

  function v6RollOdoStep(
    keys,
    fromValue,
    toValue,
    token
  ) {
    const fromDigits = v6OdoDigits(fromValue);
    const toDigits = v6OdoDigits(toValue);

    keys.forEach((key, index) => {
      const fromDigit = fromDigits[index];
      const toDigit = toDigits[index];

      if (fromDigit === toDigit) return;

      const drum =
        sheet.querySelector(`[data-key="${key}"]`);

      if (!drum) return;

      const distance = Math.abs(
        v6OdoOffset(toDigit) -
        v6OdoOffset(fromDigit)
      );

      drum.style.setProperty(
        "transition",
        "none",
        "important"
      );

      drum.style.setProperty(
        "background-position-y",
        v6OdoY(fromDigit),
        "important"
      );

      void drum.offsetHeight;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (sheet._v6OdoToken !== token) return;

          if (distance <= 45) {
            drum.style.setProperty(
              "transition",
              `background-position-y ${V6_ODO_ROLL_MS}ms linear`,
              "important"
            );

            drum.style.setProperty(
              "background-position-y",
              v6OdoY(toDigit),
              "important"
            );
          } else {
            const wrapHeight = 302;

            const wrappedTarget =
              fromDigit === 9 && toDigit === 8
                ? v6OdoOffset(toDigit) + 4 + wrapHeight
                : v6OdoOffset(toDigit) + 4 - wrapHeight;

            drum.style.setProperty(
              "background-repeat",
              "repeat-y",
              "important"
            );

            drum.style.setProperty(
              "transition",
              `background-position-y ${V6_ODO_ROLL_MS}ms linear`,
              "important"
            );

            drum.style.setProperty(
              "background-position-y",
              `calc(50% + ${wrappedTarget}px)`,
              "important"
            );

            setTimeout(() => {
              if (sheet._v6OdoToken !== token) return;

              drum.style.setProperty(
                "transition",
                "none",
                "important"
              );

              drum.style.setProperty(
                "background-repeat",
                "no-repeat",
                "important"
              );

              drum.style.setProperty(
                "background-position-y",
                v6OdoY(toDigit),
                "important"
              );
            }, V6_ODO_ROLL_MS);
          }
        });
      });
    });
  }

  function v6StartOdoCrawl(
    keys,
    fromValue,
    toValue,
    displayDatasetKey,
    timerProperty,
    token
  ) {
    clearTimeout(sheet[timerProperty]);

    let displayed = Math.max(
      0,
      Math.min(
        999,
        Math.floor(Number(fromValue) || 0)
      )
    );

    const target = Math.max(
      0,
      Math.min(
        999,
        Math.floor(Number(toValue) || 0)
      )
    );

    v6SetOdoValue(keys, displayed);
    sheet.dataset[displayDatasetKey] =
      String(displayed);

    if (displayed === target) return;

    const direction =
      target > displayed ? 1 : -1;

    const step = () => {
      if (sheet._v6OdoToken !== token) return;

      const next =
        displayed + direction;

      v6RollOdoStep(
        keys,
        displayed,
        next,
        token
      );

      displayed = next;

      sheet.dataset[displayDatasetKey] =
        String(displayed);

      if (displayed !== target) {
        sheet[timerProperty] =
          setTimeout(
            step,
            V6_ODO_STEP_MS
          );
      }
    };

    sheet[timerProperty] =
      setTimeout(
        step,
        V6_ODO_START_HOLD_MS
      );
  }

  const healthKeys = [
    "HEALTHODO100",
    "HEALTHODO10",
    "HEALTHODO"
  ];

  const maxKeys = [
    "HEALTHODO100MAX",
    "HEALTHODO10MAX",
    "HEALTHODOMAX"
  ];

  sheet._v6OdoToken =
    (sheet._v6OdoToken ?? 0) + 1;

  const odoToken =
    sheet._v6OdoToken;

  clearTimeout(
    sheet._v6HealthRollTimer
  );

  sheet._v6HealthRollTimer =
    setTimeout(() => {
      if (
        sheet._v6OdoToken !== odoToken
      ) return;

      v6StartOdoCrawl(
        healthKeys,
        previousHealth,
        health,
        "v6DisplayedHealth",
        "_v6HealthCrawlTimer",
        odoToken
      );

      v6StartOdoCrawl(
        maxKeys,
        previousMaxHealth,
        maxHealth,
        "v6DisplayedMaxHealth",
        "_v6MaxHealthCrawlTimer",
        odoToken
      );
    }, 50);

  sheet.dataset.v6LastHealth =
    String(health);

  sheet.dataset.v6LastMaxHealth =
    String(maxHealth);
      const vehicleTemplate =
  game.actors.getName("Vehicle");

const isVehicle =
  vehicleTemplate &&
  actor.system?.template === vehicleTemplate.id;

        const healthMultDrum =
    sheet.querySelector('[data-key="HMULT"] select');

  if (healthMultDrum && !isVehicle) {
	      	  
    const digit = Math.max(
      0,
      Math.min(
        9,
        Math.floor(Number(props.HMULT ?? 0))
      )
    );

    const offset =
      digit === 9 ? 32 : digit * -30;

    if (digit === 0) {
      healthMultDrum.style.removeProperty(
        "background-position"
      );
    } else {
      healthMultDrum.style.setProperty(
        "background-position",
        `center calc(50% + ${offset + 4}px)`,
        "important"
      );
    }
  }
}
   
function v6SetNonLethalBar(
  sheet,
  actor,
  barSelector = '[data-key="NLBar"] img'
) {
  const bar = sheet.querySelector(barSelector);
  if (!bar) return;

  const dmg = Number(actor?.system?.props?.NONLETHALDMG ?? 0);
  const maxHealth = Number(actor?.system?.props?.MAXHEALTH ?? 0);

  if (maxHealth <= 0) return;

  const ratio = Math.max(0, Math.min(1, dmg / maxHealth));
  const sweep = 180 * ratio;

  const mask = `conic-gradient(
    from 270deg at 50% 50%,
    black 0deg ${sweep}deg,
    transparent ${sweep}deg 360deg
  )`;

  bar.style.setProperty(
    "-webkit-mask-image",
    mask,
    "important"
  );

  bar.style.setProperty(
    "mask-image",
    mask,
    "important"
  );
}
   async function v6RenderDialogFromSheet(sheet, config) {

  const parentApp =
    [
      ...foundry.applications.api.ApplicationV2.instances()
    ].find(app =>
      app.element === sheet
    );

  const dialog =
    new foundry.applications.api.DialogV2(config);

  if (
    parentApp &&
    typeof parentApp.renderChild === "function"
  ) {

    await parentApp.renderChild(
      dialog,
      {
        force: true
      }
    );

  } else {

    await dialog.render({
      force: true
    });

  }

  return dialog;
}
	async function v6PromptFromSheet(sheet, config) {

  const parentApp =
    [
      ...foundry.applications.api.ApplicationV2.instances()
    ].find(app =>
      app.element === sheet
    );

		console.log("V6 PROMPT PARENT CHECK:", {
  sheet,
  sheetDocument: sheet?.ownerDocument,
  parentApp,
  applications: [
    ...foundry.applications.api.ApplicationV2.instances()
  ].map(app => ({
    id: app.id,
    element: app.element,
    sameElement: app.element === sheet,
    sameDocument:
      app.element?.ownerDocument === sheet?.ownerDocument
  }))
});
		
  const {
    ok = {},
    ...dialogConfig
  } = config;

  return await new Promise(async resolve => {

    let settled = false;

    const finish = value => {

      if (settled) return;

      settled = true;
      resolve(value);
    };

    const originalCallback =
      ok.callback;

    const dialog =
      new foundry.applications.api.DialogV2({
        ...dialogConfig,

        buttons: [
          {
            action: "ok",
            label: ok.label ?? "OK",
            default: true,

            callback: async (...args) => {

              const value =
                originalCallback
                  ? await originalCallback(...args)
                  : "ok";

              finish(value);

              return value;
            }
          }
        ]
      });
	
    dialog.addEventListener(
      "close",
      () => finish(null),
      {
        once: true
      }
    );

    if (
      parentApp &&
      typeof parentApp.renderChild === "function"
    ) {

      await parentApp.renderChild(
        dialog,
        {
          force: true
        }
      );

       } else {

      await dialog.render({
        force: true
      });
    }

    if (typeof config.render === "function") {
      config.render(null, dialog);
    }
  });
}
async function v6OpenHealthDialog(actor, sheet) {
  const props = actor?.system?.props ?? {};

  const health = Number(props.Health ?? 0);
  const maxHealth = Number(props.MAXHEALTH ?? 0);
  const nonLethal = Number(props.NONLETHALDMG ?? 0);
  const protection = Number(props.PROTECTION ?? 0);

  const persistentType = props.PERSISTENTTYPE ?? "blank";
  const persistentDmg = Number(props.PERSISTENTDMG ?? 0);
  const persistentDuration = Number(props.PERSISTENTDURATION ?? 0);
const persistentIndefinite =
  props.PERSISTENTINDEFINITE ?? true;
  const vehicleTemplate = game.actors.getName("Vehicle");

  const isVehicle =
    vehicleTemplate &&
    actor.system?.template === vehicleTemplate.id;

  await v6RenderDialogFromSheet(sheet, {
    window: {
      title: `${actor.name}: Health`
    },

    content: `
      <div style="text-align:center;">
        <h2>V6 HEALTH INTERFACE</h2>

        <p><strong>Health:</strong> ${health} / ${maxHealth}</p>
        <p><strong>Non-Lethal Damage:</strong> ${nonLethal}</p>
        <p><strong>Protection:</strong> ${protection}</p>

        ${isVehicle && protection > 0 ? `
          <p>
            <strong>VEHICLE ARMOR:</strong>
            Weapons with Base Damage ${protection} or less cause Cosmetic Damage Only.
          </p>
        ` : ""}

        <hr>

        <div style="margin: 12px 0;">
          <label for="v6hi-damage"><strong>Amount:</strong></label>
          <input
            id="v6hi-damage"
            name="damage"
            type="number"
            min="0"
            value="0"
            style="width: 80px; margin-left: 8px; text-align:center;"
          >
        </div>

        <div style="margin: 12px 0;">
          <strong>Damage Type:</strong>

          <label style="margin-left: 10px;">
            <input
              type="radio"
              name="damageType"
              value="lethal"
              checked
            >
            Lethal
          </label>

          <label style="margin-left: 10px;">
            <input
              type="radio"
              name="damageType"
              value="nonlethal"
            >
            Non-Lethal
          </label>
        </div>
		        <div style="margin: 12px 0;">
          <label>
            <input type="checkbox" id="v6hi-bypass-protection">
            Bypass Protection
          </label>
        </div>
      </div>
    `,

    buttons: [
      {
        action: "damage",
        label: "APPLY DAMAGE",

        callback: async (event, button, dialog) => {
          const damageInput =
            dialog.element.querySelector("#v6hi-damage");

          const damage = Math.max(
            0,
            Number(damageInput?.value ?? 0)
          );

          const damageType =
            dialog.element.querySelector(
              'input[name="damageType"]:checked'
            )?.value;

          const bypassProtection =
            dialog.element.querySelector("#v6hi-bypass-protection")?.checked === true;
			
          if (damageType === "nonlethal") {

            if (isVehicle) {
              ui.notifications.info(
                `${actor.name}: Cosmetic damage only.`
              );
              return;
            }

            const currentNonLethal = Number(
              actor.system?.props?.NONLETHALDMG ?? 0
            );

            const currentHealth = Number(
              actor.system?.props?.Health ?? 0
            );

            const currentMaxHealth = Number(
              actor.system?.props?.MAXHEALTH ?? 0
            );

            const characterTemplate =
              game.actors.getName("Character");

            const beastTemplate =
              game.actors.getName("Beast");

            const usesPersonalProtection =
              (characterTemplate &&
                actor.system?.template === characterTemplate.id) ||
              (beastTemplate &&
                actor.system?.template === beastTemplate.id);

            const currentProtection =
              !bypassProtection && usesPersonalProtection
                ? Number(actor.system?.props?.PROTECTION ?? 0)
                : 0;

            const damageTaken =
              Math.max(0, damage - currentProtection);

            const totalNonLethal =
              currentNonLethal + damageTaken;

            const newNonLethal =
              Math.min(totalNonLethal, currentMaxHealth);

            const overflow =
              Math.max(0, totalNonLethal - currentMaxHealth);

            const newHealth =
              Math.max(0, currentHealth - overflow);

            await actor.update({
              "system.props.NONLETHALDMG": newNonLethal,
              "system.props.Health": newHealth
            });

            ui.notifications.info(
              `${actor.name}: Incoming ${damage} — Protection ${currentProtection} — Non-Lethal Taken ${damageTaken}`
            );

          } else {

            const currentHealth = Number(
              actor.system?.props?.Health ?? 0
            );

            const characterTemplate =
              game.actors.getName("Character");

            const beastTemplate =
              game.actors.getName("Beast");

            const usesPersonalProtection =
              (characterTemplate &&
                actor.system?.template === characterTemplate.id) ||
              (beastTemplate &&
                actor.system?.template === beastTemplate.id);

            const currentProtection =
              !bypassProtection && (usesPersonalProtection || isVehicle)
                ? Number(actor.system?.props?.PROTECTION ?? 0)
                : 0;

            const damageTaken =
              Math.max(0, damage - currentProtection);

            const newHealth =
              Math.max(0, currentHealth - damageTaken);

            await actor.update({
              "system.props.Health": newHealth
            });

            ui.notifications.info(
              `${actor.name}: Incoming ${damage} — Protection ${currentProtection} — Damage Taken ${damageTaken}`
            );
          }
        }
      },

      {
        action: "heal",
        label: "HEAL",

callback: async (event, button, dialog) => {
  const damageInput =
    dialog.element.querySelector("#v6hi-damage");

  const healing = Math.max(
    0,
    Number(damageInput?.value ?? 0)
  );

  const damageType =
    dialog.element.querySelector(
      'input[name="damageType"]:checked'
    )?.value;

  if (damageType === "nonlethal") {

    const currentNonLethal = Number(
      actor.system?.props?.NONLETHALDMG ?? 0
    );

    const newNonLethal =
      Math.max(0, currentNonLethal - healing);

    await actor.update({
      "system.props.NONLETHALDMG": newNonLethal
    });

  } else {

    const currentHealth = Number(
      actor.system?.props?.Health ?? 0
    );

    const currentMaxHealth = Number(
      actor.system?.props?.MAXHEALTH ?? 0
    );

    const newHealth =
      Math.min(
        currentMaxHealth,
        currentHealth + healing
      );

    await actor.update({
      "system.props.Health": newHealth
    });
  }
}
      },

      {
        action: "continuing",
        label: "CONTINUING DAMAGE",

        callback: async () => {
          await v6RenderDialogFromSheet(sheet, {
            window: {
              title: `${actor.name}: Continuing Damage`
            },

            content: `
              <div style="text-align:center;">
                <h2>CONTINUING DAMAGE</h2>

                <div style="margin: 12px 0;">
                  <label><strong>Type:</strong></label>

                  <select id="v6hi-persistent-type">
                    <option
                      value="fire"
                      ${persistentType === "fire" ? "selected" : ""}
                    >
                      Fire
                    </option>

                    <option
                      value="acid"
                      ${persistentType === "acid" ? "selected" : ""}
                    >
                      Acid
                    </option>
                  </select>
                </div>

                <div style="margin: 12px 0;">
                  <label><strong>Damage:</strong></label>

                  <input
                    id="v6hi-persistent-dmg"
                    type="number"
                    min="0"
                    value="${persistentDmg}"
                    style="width: 80px; text-align:center;"
                  >
                </div>

                <div style="margin: 12px 0;">
                  <label><strong>Duration:</strong></label>

                  <input
                    id="v6hi-persistent-duration"
                    type="number"
                    min="0"
                    value="${persistentDuration}"
                    style="width: 80px; text-align:center;"
                  >
                </div>
                <div style="margin: 12px 0;">
                  <label>
                    <input
                      id="v6hi-persistent-indefinite"
                      type="checkbox"
                      ${persistentIndefinite ? "checked" : ""}
                    >
                    <strong>Until cleared</strong>
                  </label>
                </div>				
              </div>
            `,

            buttons: [
              {
                action: "set",
                label: "SET",

                callback: async (event, button, dialog) => {
                  const type =
                    dialog.element.querySelector(
                      "#v6hi-persistent-type"
                    )?.value ?? "blank";

                  const damage = Math.max(
                    0,
                    Number(
                      dialog.element.querySelector(
                        "#v6hi-persistent-dmg"
                      )?.value ?? 0
                    )
                  );

                  const duration = Math.max(
                    0,
                    Number(
                      dialog.element.querySelector(
                        "#v6hi-persistent-duration"
                      )?.value ?? 0
                    )
                  );

                  await actor.update({
                    "system.props.PERSISTENTTYPE": type,
                    "system.props.PERSISTENTDMG": damage,
                   	"system.props.PERSISTENTDURATION": duration,
					"system.props.PERSISTENTINDEFINITE":
  					dialog.element.querySelector(
    				"#v6hi-persistent-indefinite"
  					)?.checked ?? true
                  });
                }
              },

              {
                action: "clear",
                label: "CLEAR",

                callback: async () => {
                  await actor.update({
                    "system.props.PERSISTENTTYPE": "blank",
					"system.props.PERSISTENTDMG": 0,
					"system.props.PERSISTENTDURATION": 0,
					"system.props.PERSISTENTINDEFINITE": true
                  });
                }
              },

              {
                action: "close",
                label: "Close"
              }
            ],

          });
        }
      },

      {
        action: "close",
        label: "Close"
      }
    ],

  });
}

   function v6DisableDashboardHitbox(sheet) {

  const dashInd =
    sheet.querySelector(
      '[data-key="DASHIND"]'
    );

  if (!dashInd) return;

  dashInd.style.setProperty(
    "pointer-events",
    "none",
    "important"
  );

  dashInd
    .querySelectorAll("*")
    .forEach(element => {

      element.style.setProperty(
        "pointer-events",
        "none",
        "important"
      );

    });

	   const proneControls =
  dashInd.querySelectorAll(
    '[data-key="PRONEFALSE"], [data-key="PRONETRUE"]'
  );

proneControls.forEach(control => {

  control.style.setProperty(
    "pointer-events",
    "auto",
    "important"
  );

  control
    .querySelectorAll("*")
    .forEach(element => {

      element.style.setProperty(
        "pointer-events",
        "auto",
        "important"
      );

    });
});
	   
}
function v6ArmHealthDial(sheet, actor) {
   const vehicleTemplate =
  game.actors.getName("Vehicle");

const isVehicleSheet =
  vehicleTemplate &&
  actor.system?.template === vehicleTemplate.id;

if (isVehicleSheet) {
  sheet.classList.add("v6-vehicle-sheet");

  const healthMult =
  sheet.querySelector('[data-key="HMULT"]');

if (healthMult) {
  healthMult.title =
    "Atomic Highway uses Health Mult 15 by default. Change only if using a house rule.";
}
}
  v6SetHealthNeedle(sheet, actor);
  v6SetHealthOdometer(sheet, actor);
  v6SetNonLethalBar(sheet, actor);
  v6DisableDashboardHitbox(sheet);	
     const healthDial = sheet.querySelector('[data-key="HEALTHDIAL"]');

if (healthDial) {
  healthDial.style.cursor = "pointer";

  healthDial.onclick = (event) => {
    event.preventDefault();
    event.stopPropagation();

    v6OpenHealthDialog(actor, sheet);
  };
}
     
const observer = new MutationObserver(() => {
v6SetHealthNeedle(sheet, actor);
v6SetHealthOdometer(sheet, actor);
v6SetNonLethalBar(sheet, actor);
v6DisableDashboardHitbox(sheet);
  const currentHealthDial =
    sheet.querySelector('[data-key="HEALTHDIAL"]');

  if (currentHealthDial) {
    currentHealthDial.style.cursor = "pointer";

    currentHealthDial.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();

      v6OpenHealthDialog(actor, sheet);
    };
  }
});

    observer.observe(sheet, {
      childList: true,
      subtree: true
    });

    globalThis.v6HealthDialObservers.set(sheet, observer);

     sheet.dataset.v6HealthDialArmed = "true";
     
// Beast Name: stack label above input after CSB finishes rendering
setTimeout(() => {
    const bname = sheet.querySelector('[data-key="bname"]');

    if (bname) {
        bname.style.setProperty("display", "flex", "important");
        bname.style.setProperty("flex-direction", "column", "important");
        bname.style.setProperty("align-items", "flex-start", "important");
    }
}, 500);  

    console.log(`V6 Health Dial armed: ${actor.name}`);
  }

  function v6FindHealthDials() {
    const sheets =
  v6GetApplicationRoots();

    for (const sheet of sheets) {
      if (sheet.dataset.v6HealthDialArmed === "true") continue;

      const needle = sheet.querySelector(".v6-health-dial-needle");
      if (!needle) continue;

      const actor = game.actors.find(a =>
        sheet.id?.includes(a.id)
      );

      if (!actor) continue;

      v6ArmHealthDial(sheet, actor);
    }
  }

  globalThis.v6HealthDialStartupObserver =
    new MutationObserver(() => {
      v6FindHealthDials();
    });

  globalThis.v6HealthDialStartupObserver.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );

  v6FindHealthDials();

  /* =========================================
     SKILL DRUMS
     ========================================= */

  function v6ArmSkillDrum(root, actor, drumKey, skillKey, skillName) {

    function setDrum() {
      const drum = root.querySelector(`[data-key="${drumKey}"]`);

      if (!drum) return;

      const skillValue = Number(actor.system?.props?.[skillKey] ?? 0);
      const digit = Math.max(0, Math.min(9, Math.floor(skillValue)));
      const offset = digit === 9 ? 32 : digit * -30;

      if (digit === 0) {
        drum.style.removeProperty("background-position");
      } else {
        drum.style.setProperty(
          "background-position",
          `center calc(50% + ${offset + 4}px)`,
          "important"
        );
      }

      drum.onclick = async (event) => {
        event.preventDefault();
        event.stopPropagation();

        const current = Number(actor.system?.props?.[skillKey] ?? 0);

        const result = await v6PromptFromSheet(root, {
          window: {
            title: skillName
          },

          content: `
            <div style="padding: 8px;">
              <label>${skillName}:</label>

              <div style="
                display: grid;
                grid-template-columns: 50px 1fr 50px;
                gap: 8px;
                align-items: center;
                margin-top: 6px;
              ">
                <button type="button" data-action="minus">−1</button>

                <input
                  type="number"
                  name="skillValue"
                  value="${current}"
                  min="0"
                  max="5"
                  step="1"
                  style="text-align: center;"
                  autofocus
                >

                <button type="button" data-action="plus">+1</button>
              </div>
            </div>
          `,

          render: (event, dialog) => {
			              console.log("V6 SKILL POPUP — RENDER SORK");
            const input =
              dialog.element.querySelector('[name="skillValue"]');

            const minus =
              dialog.element.querySelector('[data-action="minus"]');

            const plus =
              dialog.element.querySelector('[data-action="plus"]');

            minus.onclick = () => {
              const value = Number(input.value) || 0;
              input.value = Math.max(0, value - 1);
            };

            plus.onclick = () => {
              const value = Number(input.value) || 0;
              input.value = Math.min(5, value + 1);
            };
          },

          ok: {
            label: "SET",
            callback: (event, button, dialog) => {
              return Number(
                dialog.element.querySelector('[name="skillValue"]').value
              );
            }
          }
        });

        if (result === null || result === undefined) return;

        const value =
          Math.max(0, Math.min(5, Math.floor(Number(result) || 0)));

        await actor.update({
          [`system.props.${skillKey}`]: value
        });
      };
    }

    setDrum();

    const observer = new MutationObserver(() => {
      setDrum();
    });

    observer.observe(root, {
      childList: true,
      subtree: true
    });
  }

  /* V6 SKILL DRUM TEST — ATHLETICS ONLY */

  function v6FindSkillDrums() {
    const sheets =
  v6GetApplicationRoots();

    for (const sheet of sheets) {
      if (sheet.dataset.v6SkillDrumsArmed === "true") continue;

      const athleticsDrum =
        sheet.querySelector('[data-key="DAthletics"]');

      if (!athleticsDrum) continue;

      const actor = game.actors.find(a =>
        sheet.id?.includes(a.id)
      );

      if (!actor) continue;

          v6ArmSkillDrum(sheet, actor, "DAthletics",  "Athletics",  "Athletics");
      v6ArmSkillDrum(sheet, actor, "DBoat",       "Boat",       "Boat");
      v6ArmSkillDrum(sheet, actor, "DBrawl",      "Brawl",      "Brawl");
      v6ArmSkillDrum(sheet, actor, "DCriminal",   "Criminal",   "Criminal");
      v6ArmSkillDrum(sheet, actor, "DDrive",      "Drive",      "Drive");
      v6ArmSkillDrum(sheet, actor, "DHeal",       "Heal",       "Heal");
      v6ArmSkillDrum(sheet, actor, "DIntimidate", "Intimidate", "Intimidate");
      v6ArmSkillDrum(sheet, actor, "DLore",       "Lore",       "Lore");
      v6ArmSkillDrum(sheet, actor, "DMelee",      "Melee",      "Melee");
      v6ArmSkillDrum(sheet, actor, "DNotice",     "Notice",     "Notice");
      v6ArmSkillDrum(sheet, actor, "DPersuade",   "Persuade",   "Persuade");
      v6ArmSkillDrum(sheet, actor, "DPilot",      "Pilot",      "Pilot");
      v6ArmSkillDrum(sheet, actor, "DRide",       "Ride",       "Ride");
      v6ArmSkillDrum(sheet, actor, "DScavenge",   "Scavenge",   "Scavenge");
      v6ArmSkillDrum(sheet, actor, "DShoot",      "Shoot",      "Shoot");
      v6ArmSkillDrum(sheet, actor, "DSleight",    "Sleight",    "Sleight");
      v6ArmSkillDrum(sheet, actor, "DStealth",    "Stealth",    "Stealth");
      v6ArmSkillDrum(sheet, actor, "DSurvive",    "Survive",    "Survive");
      v6ArmSkillDrum(sheet, actor, "DTech",       "Tech",       "Tech");
      v6ArmSkillDrum(sheet, actor, "DZoofinity",  "Zoofinity",  "Zoofinity");
      v6ArmSkillDrum(sheet, actor, "DCustom1",    "Custom1",    "Custom 1");
      v6ArmSkillDrum(sheet, actor, "DCustom2",    "Custom2",    "Custom 2");
      v6ArmSkillDrum(sheet, actor, "DCustom3",    "Custom3",    "Custom 3");
      v6ArmSkillDrum(sheet, actor, "DCustom4",    "Custom4",    "Custom 4");

      sheet.dataset.v6SkillDrumsArmed = "true";
    }
  }

  globalThis.v6SkillDrumStartupObserver =
    new MutationObserver(() => {
      v6FindSkillDrums();
    });

  globalThis.v6SkillDrumStartupObserver.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );

  v6FindSkillDrums();
  
  /* =========================================
     GARAGE
     ========================================= */

  if (globalThis.v6GarageObserver) {
    globalThis.v6GarageObserver.disconnect();
  }

  globalThis.v6ArmedGarages = new WeakSet();

  async function v6ArmGarages() {

    const garages =
  v6GetApplicationRoots()
    .flatMap(root =>
      [...root.querySelectorAll(".v6-garage-drop")]
    );
    for (const garage of garages) {

      if (globalThis.v6ArmedGarages.has(garage)) continue;

      globalThis.v6ArmedGarages.add(garage);

      const sheet = garage.closest(".application");
		const doc =
  			garage.ownerDocument;
      console.log("V6 NEW GARAGE DETECTED:", {
        garage,
        sheet,
        sheetId: sheet?.id
      });

      const actorId =
        sheet?.id?.replace("CharacterSheetV2-Actor-", "");

      const owner = game.actors.get(actorId);

      if (!owner) {
        console.warn("V6 GARAGE: Could not identify owner.", {
          actorId,
          sheet
        });
        continue;
      }

      console.log(
        "V6 GARAGE OWNER:",
        owner.name,
        owner.id
      );

      const savedUuids =
        owner.getFlag("world", "v6GarageVehicles") ?? [];

      console.log(
        "V6 SAVED VEHICLES:",
        savedUuids
      );

      const originalLabel =
        garage.querySelector(".v6-garage-drop-label");

      if (!originalLabel) continue;

      let list =
        garage.querySelector(".v6-garage-list");

      if (!list) {
        list = doc.createElement("div");
        list.classList.add("v6-garage-list");

        originalLabel.insertAdjacentElement(
          "beforebegin",
          list
        );
      }

      list.replaceChildren();

      originalLabel.textContent = "PARK VEHICLE HERE";
      originalLabel.style.display = "";

      if (savedUuids.length > 0) {

        for (const uuid of savedUuids) {

          const vehicle = await fromUuid(uuid);

          if (!vehicle) continue;

          const entry =
            doc.createElement("div");

          entry.classList.add("v6-garage-entry");

          entry.style.display = "flex";
          entry.style.alignItems = "center";
          entry.style.justifyContent = "center";
          entry.style.gap = "6px";

          const vehicleLink =
            doc.createElement("span");

          vehicleLink.textContent = vehicle.name;
          vehicleLink.style.cursor = "pointer";
          vehicleLink.style.textDecoration = "underline";

          vehicleLink.onclick = async (event) => {
  event.preventDefault();
  event.stopPropagation();

  await vehicle.setFlag(
    "world",
    "v6GarageOperator",
    owner.id
  );

  const vehicleSheet =
    vehicle.sheet;

  const parentApp =
    [
      ...foundry.applications.api.ApplicationV2.instances()
    ].find(app =>
      app.element === sheet
    );

  if (
    parentApp &&
    vehicleSheet &&
    typeof parentApp.renderChild === "function"
  ) {

    vehicleSheet._v6RenderAsChild = true;

    try {

      await parentApp.renderChild(
        vehicleSheet,
        {
          force: true
        }
      );

      vehicleSheet.setPosition({
        width: 762,
        height: 778
      });

      v6KillCsbActorChrome(
        vehicleSheet.element
      );

      v6InstallDetachButton(
        vehicleSheet
      );

    } catch (error) {

      vehicleSheet._v6RenderAsChild = false;

      console.warn(
        "V6 VEHICLE CHILD RENDER FAILED:",
        vehicle.name,
        error
      );

    }

    return;
  }

  vehicleSheet?.render(true);
};
          const removeButton =
            doc.createElement("span");

          removeButton.textContent = "×";
          removeButton.title =
            `Remove ${vehicle.name} from Garage`;

          removeButton.style.cursor = "pointer";
          removeButton.style.fontWeight = "bold";

          removeButton.onclick = async (event) => {
            event.preventDefault();
            event.stopPropagation();

            const currentUuids =
              owner.getFlag(
                "world",
                "v6GarageVehicles"
              ) ?? [];

            const newUuids =
              currentUuids.filter(
                savedUuid => savedUuid !== uuid
              );

            await owner.setFlag(
              "world",
              "v6GarageVehicles",
              newUuids
            );

            ui.notifications.info(
              `${vehicle.name} removed from ${owner.name}'s Garage.`
            );
          };

          entry.appendChild(vehicleLink);
          entry.appendChild(removeButton);

          list.appendChild(entry);
        }
      }

      const dragDrop =
        new foundry.applications.ux.DragDrop({

          dropSelector: ".v6-garage-drop",

          permissions: {
            drop: () => true
          },

          callbacks: {

            drop: async (event) => {

              const data =
                foundry.applications.ux.TextEditor
                  .implementation
                  .getDragEventData(event);

              console.log(
                "V6 AUTO GARAGE DROP:",
                data
              );

              if (
                data.type !== "Actor" ||
                !data.uuid
              ) return;

              const vehicle =
                await fromUuid(data.uuid);

              if (!vehicle) return;

              const vehicleTemplate =
                game.actors.getName("Vehicle");

              if (
                !vehicleTemplate ||
                vehicle.system?.template !==
                  vehicleTemplate.id
              ) {
                ui.notifications.warn(
                  `${vehicle.name} is not a vehicle and cannot be parked in ${owner.name}'s Garage.`
                );
                return;
              }

              let currentUuids =
                owner.getFlag(
                  "world",
                  "v6GarageVehicles"
                ) ?? [];

              if (
                currentUuids.includes(data.uuid)
              ) {
                ui.notifications.warn(
                  `${vehicle.name} is already in ${owner.name}'s Garage.`
                );
                return;
              }

              currentUuids = [
                ...currentUuids,
                data.uuid
              ];

              await owner.setFlag(
                "world",
                "v6GarageVehicles",
                currentUuids
              );

              ui.notifications.info(
                `${vehicle.name} added to ${owner.name}'s Garage.`
              );
            }
          }
        });

      dragDrop.bind(garage);

      console.log(
        "V6 AUTO GARAGE ARMED:",
        owner.name
      );


    }
  }

  globalThis.v6GarageObserver =
    new MutationObserver(() => {
      v6ArmGarages();
    });

  globalThis.v6GarageObserver.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );

  await v6ArmGarages();


  /* =========================================
     STABLE
     ========================================= */

  if (globalThis.v6StableObserver) {
    globalThis.v6StableObserver.disconnect();
  }

  globalThis.v6ArmedStables = new WeakSet();

  async function v6ArmStables() {

    const stables =
  v6GetApplicationRoots()
    .flatMap(root =>
      [...root.querySelectorAll(".v6-stable-drop")]
    );

    for (const stable of stables) {

      if (globalThis.v6ArmedStables.has(stable)) continue;

      globalThis.v6ArmedStables.add(stable);

      const sheet = stable.closest(".application");
		const doc =
  			stable.ownerDocument;
      console.log("V6 NEW STABLE DETECTED:", {
        stable,
        sheet,
        sheetId: sheet?.id
      });

      const actorId =
        sheet?.id?.replace("CharacterSheetV2-Actor-", "");

      const owner = game.actors.get(actorId);

      if (!owner) {
        console.warn(
          "V6 STABLE: Could not identify owner.",
          {
            actorId,
            sheet
          }
        );
        continue;
      }

      console.log(
        "V6 STABLE OWNER:",
        owner.name,
        owner.id
      );

      const savedUuids =
        owner.getFlag("world", "v6StableBeasts") ?? [];

      console.log(
        "V6 SAVED BEASTS:",
        savedUuids
      );

      const originalLabel =
        stable.querySelector(".v6-stable-drop-label");

      if (!originalLabel) continue;

      let list =
        stable.querySelector(".v6-stable-list");

      if (!list) {
        list = doc.createElement("div");
        list.classList.add("v6-stable-list");

        originalLabel.insertAdjacentElement(
          "beforebegin",
          list
        );
      }

      list.replaceChildren();

      originalLabel.textContent = "DRAG BEAST HERE";
      originalLabel.style.display = "";

      if (savedUuids.length > 0) {

        for (const uuid of savedUuids) {

          const beast = await fromUuid(uuid);

          if (!beast) continue;

          const entry =
          doc.createElement("div");

          entry.classList.add("v6-stable-entry");

          entry.style.display = "flex";
          entry.style.alignItems = "center";
          entry.style.justifyContent = "center";
          entry.style.gap = "6px";

          const beastLink =
          doc.createElement("span");

          beastLink.textContent = beast.name;
          beastLink.style.cursor = "pointer";
          beastLink.style.textDecoration = "underline";

        beastLink.onclick = async (event) => {
  event.preventDefault();
  event.stopPropagation();

  const beastSheet =
    beast.sheet;

  const parentApp =
    [
      ...foundry.applications.api.ApplicationV2.instances()
    ].find(app =>
      app.element === sheet
    );

  if (
    parentApp &&
    beastSheet &&
    typeof parentApp.renderChild === "function"
  ) {

    beastSheet._v6RenderAsChild = true;

try {

  await parentApp.renderChild(
    beastSheet,
    {
      force: true
    }
  );

  /*
   * Give child the same standard dimensions.
   */
  beastSheet.setPosition({
    width: 762,
    height: 778
  });

  v6KillCsbActorChrome(
    beastSheet.element
  );

  v6InstallDetachButton(
    beastSheet
  );

} catch (error) {

  beastSheet._v6RenderAsChild = false;

  console.warn(
    "V6 CHILD RENDER FAILED:",
    beast.name,
    error
  );

}

    return;
  }

  beastSheet?.render(true);
};

          const removeButton =
            doc.createElement("span");

          removeButton.textContent = "×";
          removeButton.title =
            `Remove ${beast.name} from Stable`;

          removeButton.style.cursor = "pointer";
          removeButton.style.fontWeight = "bold";

          removeButton.onclick = async (event) => {
            event.preventDefault();
            event.stopPropagation();

            const currentUuids =
              owner.getFlag(
                "world",
                "v6StableBeasts"
              ) ?? [];

            const newUuids =
              currentUuids.filter(
                savedUuid => savedUuid !== uuid
              );

            await owner.setFlag(
              "world",
              "v6StableBeasts",
              newUuids
            );

            ui.notifications.info(
              `${beast.name} removed from ${owner.name}'s Stable.`
            );
          };

          entry.appendChild(beastLink);
          entry.appendChild(removeButton);

          list.appendChild(entry);
        }
      }

      const dragDrop =
        new foundry.applications.ux.DragDrop({

          dropSelector: ".v6-stable-drop",

          permissions: {
            drop: () => true
          },

          callbacks: {

            drop: async (event) => {

              const data =
                foundry.applications.ux.TextEditor
                  .implementation
                  .getDragEventData(event);

              console.log(
                "V6 AUTO STABLE DROP:",
                data
              );

              if (
                data.type !== "Actor" ||
                !data.uuid
              ) return;

              const beast =
                await fromUuid(data.uuid);

              if (!beast) return;

              const beastTemplate =
                game.actors.getName("Beast");

              if (
                !beastTemplate ||
                beast.system?.template !==
                  beastTemplate.id
              ) {
                ui.notifications.warn(
                  `${beast.name} is not a beast and cannot be placed in ${owner.name}'s Stable.`
                );
                return;
              }

              let currentUuids =
                owner.getFlag(
                  "world",
                  "v6StableBeasts"
                ) ?? [];

              if (
                currentUuids.includes(data.uuid)
              ) {
                ui.notifications.warn(
                  `${beast.name} is already in ${owner.name}'s Stable.`
                );
                return;
              }

              currentUuids = [
                ...currentUuids,
                data.uuid
              ];

              await owner.setFlag(
                "world",
                "v6StableBeasts",
                currentUuids
              );

              ui.notifications.info(
                `${beast.name} added to ${owner.name}'s Stable.`
              );
            }
          }
        });

      dragDrop.bind(stable);

      console.log(
        "V6 AUTO STABLE ARMED:",
        owner.name
      );


    }
  }

  globalThis.v6StableObserver =
    new MutationObserver(() => {
      v6ArmStables();
    });

  globalThis.v6StableObserver.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );

  await v6ArmStables();

   /* =========================================
   V6 BEAST — ATTACK 1
   Shift+click = configure
   Click = roll
   ========================================= */

function v6ArmBeastAttack1() {

  const sheets =
  v6GetApplicationRoots();

  for (const sheet of sheets) {

    const button =
      sheet.querySelector(
        '[data-key="BATTACK1"] .custom-system-label-label'
      );

    if (!button) continue;

    const actor =
      game.actors.find(a =>
        sheet.id?.includes(a.id)
      );

    if (!actor) continue;

    /*
     * Refresh visible button name every time this
     * function sees the sheet.
     */
    const props =
      actor.system?.props ?? {};

    const attackName =
      String(
        props.BATTACK1NAME ??
        "ATTACK 1"
      ).trim() || "ATTACK 1";

    if (button.textContent !== attackName) {
        button.textContent = attackName;
      }

   const attackTitle = "";

if (button.title !== attackTitle) {
  button.title = attackTitle;
}

    /*
     * Do not attach another click handler to the
     * same rendered button.
     */
    if (
      button.dataset.v6Attack1Armed === "true"
    ) continue;

    button.dataset.v6Attack1Armed = "true";

    button.style.cursor = "pointer";

   button.onclick = async event => {

  event.preventDefault();
  event.stopPropagation();

 const currentProps =
    actor.system?.props ?? {};


      /* =====================================
         SHIFT+CLICK — CONFIGURE ATTACK
         ===================================== */

      if (event.shiftKey) {

        const currentName =
          String(
            currentProps.BATTACK1NAME ??
            "ATTACK 1"
          ).trim() || "ATTACK 1";

        const currentAttribute =
          String(
            currentProps.BATTACK1ATTRIBUTE ??
            "Nimbleness"
          );

        const currentSkill =
          String(
            currentProps.BATTACK1SKILL ??
            "Brawl"
          );

        const currentDamage =
          Number(
            currentProps.BATTACK1DAMAGE ??
            1
          );

        /*
         * RAW beasts overwhelmingly inflict
         * lethal damage, so undefined defaults
         * to Lethal.
         */
        const currentLethal =
          currentProps.BATTACK1LETHAL !== false &&
          currentProps.BATTACK1LETHAL !== "false";


        /* -----------------------------
           ATTRIBUTE DROPDOWN
           ----------------------------- */

        const attributes = [
          "Muscle",
          "Understanding",
          "Tenacity",
          "Appeal",
          "Nimbleness",
          "Toughness",
          "Senses"
        ];

        const attributeOptions =
          attributes.map(attribute => `
            <option
              value="${attribute}"
              ${
                attribute === currentAttribute
                  ? "selected"
                  : ""
              }
            >
              ${attribute}
            </option>
          `).join("");


        /* -----------------------------
           BEAST SKILL DROPDOWN
           ----------------------------- */

        const skills = [
          {
            key: "Athletics",
            label: "Athletics"
          },
          {
            key: "Brawl",
            label: "Brawl"
          },
          {
            key: "Intimidate",
            label: "Intimidate"
          },
          {
            key: "Notice",
            label: "Notice"
          },
          {
            key: "Stealth",
            label: "Stealth"
          },

          /*
           * Custom skills use their actual
           * displayed names when available.
           */
          {
            key: "Custom1",
            label:
              String(
                currentProps.CustomName1 ??
                "Custom 1"
              ).trim() || "Custom 1"
          },
          {
            key: "Custom2",
            label:
              String(
                currentProps.CustomName2 ??
                "Custom 2"
              ).trim() || "Custom 2"
          },
          {
            key: "Custom3",
            label:
              String(
                currentProps.CustomName3 ??
                "Custom 3"
              ).trim() || "Custom 3"
          },
          {
            key: "Custom4",
            label:
              String(
                currentProps.CustomName4 ??
                "Custom 4"
              ).trim() || "Custom 4"
          }
        ];

        const skillOptions =
          skills.map(skill => `
            <option
              value="${skill.key}"
              ${
                skill.key === currentSkill
                  ? "selected"
                  : ""
              }
            >
              ${foundry.utils.escapeHTML(
                skill.label
              )}
            </option>
          `).join("");


        const result =
          await foundry.applications.api.DialogV2.prompt({

            window: {
              title:
                `${actor.name}: Configure Attack 1`
            },

            content: `
              <div
                style="
                  display:grid;
                  grid-template-columns:100px 1fr;
                  gap:10px;
                  align-items:center;
                  padding:10px;
                "
              >

                <label>
                  <strong>Name:</strong>
                </label>

                <input
                  type="text"
                  name="attackName"
                  value="${foundry.utils.escapeHTML(
                    currentName
                  )}"
                >


                <label>
                  <strong>Attribute:</strong>
                </label>

                <select name="attackAttribute">
                  ${attributeOptions}
                </select>


                <label>
                  <strong>Skill:</strong>
                </label>

                <select name="attackSkill">
                  ${skillOptions}
                </select>


                <label>
                  <strong>Damage:</strong>
                </label>

                <input
                  type="number"
                  name="attackDamage"
                  min="0"
                  step="1"
                  value="${currentDamage}"
                  style="
                    width:70px;
                    text-align:center;
                  "
                >


                <label>
                  <strong>Lethal:</strong>
                </label>

                <input
                  type="checkbox"
                  name="attackLethal"
                  ${currentLethal ? "checked" : ""}
                >

              </div>
            `,

            ok: {
              label: "SAVE",

              callback:
                (event, dialogButton, dialog) => {

                  const root =
                    dialog.element;

                  return {

                    name:
                      root.querySelector(
                        '[name="attackName"]'
                      )?.value.trim() ||
                      "ATTACK 1",

                    attribute:
                      root.querySelector(
                        '[name="attackAttribute"]'
                      )?.value ||
                      "Nimbleness",

                    skill:
                      root.querySelector(
                        '[name="attackSkill"]'
                      )?.value ||
                      "Brawl",

                    damage:
                      Number(
                        root.querySelector(
                          '[name="attackDamage"]'
                        )?.value ?? 0
                      ),

                    lethal:
                      root.querySelector(
                        '[name="attackLethal"]'
                      )?.checked === true
                  };
                }
            }
          });


        if (!result) return;


        const savedDamage =
          Math.max(
            0,
            Math.floor(
              Number(result.damage) || 0
            )
          );


        await actor.update({

          "system.props.BATTACK1NAME":
            result.name,

          "system.props.BATTACK1ATTRIBUTE":
            result.attribute,

          "system.props.BATTACK1SKILL":
            result.skill,

          "system.props.BATTACK1DAMAGE":
            savedDamage,

          "system.props.BATTACK1LETHAL":
            result.lethal
        });


        /*
         * Change the visible steel button
         * immediately instead of waiting for
         * the sheet to rerender.
         */
        if (button.textContent !== result.name) {
              button.textContent = result.name;
            }

         const editToggle =
  		sheet.querySelector(
    		'input[name="system.props.WeaponEdit"]'
  	);

	const savedTitle =
  		editToggle?.checked === true
    		? `${result.name} — Shift+click to configure`
    		: "";

	if (button.title !== savedTitle) {
  	button.title = savedTitle;
		}

        return;
      }


      /* =====================================
         NORMAL CLICK — ROLL ATTACK
         ===================================== */

      const name =
        String(
          currentProps.BATTACK1NAME ??
          "ATTACK 1"
        ).trim() || "ATTACK 1";


      const attributeKey =
        String(
          currentProps.BATTACK1ATTRIBUTE ??
          "Nimbleness"
        );


      const skillKey =
        String(
          currentProps.BATTACK1SKILL ??
          "Brawl"
        );


      const baseDamage =
        Math.max(
          0,
          Number(
            currentProps.BATTACK1DAMAGE ??
            1
          )
        );


      const lethal =
        currentProps.BATTACK1LETHAL !== false &&
        currentProps.BATTACK1LETHAL !== "false";


      const damageType =
        lethal
          ? "L"
          : "N";


      /*
       * Attribute supplies the dice pool.
       */
 const attributeReference =
  currentProps[attributeKey];

const attributeProperty =
  typeof attributeReference === "string" &&
  Object.keys(currentProps).some(
    key =>
      key.toLowerCase() ===
      attributeReference.toLowerCase()
  )
    ? attributeReference
    : attributeKey;

const resolvedAttributeKey =
  Object.keys(currentProps).find(
    key =>
      key.toLowerCase() ===
      String(attributeProperty).toLowerCase()
  ) ??
  attributeProperty;

let pool =
  Number(
    currentProps[resolvedAttributeKey] ??
    0
  );

      /*
       * Attribute values above 5 become
       * automatic Successes, matching the
       * existing V6 Roll Engine behavior.
       */
      let autoSuccesses = 0;

      if (pool > 5) {
        autoSuccesses =
          pool - 5;

        pool = 5;
      }


      /*
       * Selected Beast skill supplies
       * Skill Points.
       */
 const skillReference =
  currentProps[skillKey];

const skillProperty =
  typeof skillReference === "string" &&
  Object.keys(currentProps).some(
    key =>
      key.toLowerCase() ===
      skillReference.toLowerCase()
  )
    ? skillReference
    : skillKey;

const resolvedSkillKey =
  Object.keys(currentProps).find(
    key =>
      key.toLowerCase() ===
      String(skillProperty).toLowerCase()
  ) ??
  skillProperty;

const skill =
  Number(
    currentProps[resolvedSkillKey] ??
    0
  );


      const rollEngine =
        game.macros.getName(
          "V6 Roll Engine"
        );


      if (!rollEngine) {
        ui.notifications.error(
          "V6 Roll Engine macro not found."
        );

        return;
      }

		console.log("V6 BEAST ATTACK 1 DEBUG:", {
  attributeKey,
  rawAttribute: currentProps[attributeKey],
  pool,
  skillKey,
  rawSkill: currentProps[skillKey],
  skill
});
      await rollEngine.execute({

        pool,
        autoSuccesses,

        name,

        skill,

        props: currentProps,

        actorId: actor.id,

        baseDamage,

        damageType
      });
    };
  }
}


/* =========================================
   V6 BEAST — ATTACK 1 STARTUP OBSERVER
   ========================================= */

if (globalThis.v6BeastAttack1Observer) {
  globalThis.v6BeastAttack1Observer.disconnect();
}

globalThis.v6BeastAttack1Observer =
  new MutationObserver(() => {

    v6ArmBeastAttack1();

  });

globalThis.v6BeastAttack1Observer.observe(
  document.body,
  {
    childList: true,
    subtree: true
  }
);

v6ArmBeastAttack1();

      /* =========================================
   V6 BEAST — ATTACK 2
   Shift+click = configure
   Click = roll
   ========================================= */

function v6ArmBeastAttack2() {

  const sheets =
  v6GetApplicationRoots();
	
  for (const sheet of sheets) {

    const button =
      sheet.querySelector(
        '[data-key="BATTACK2"] .custom-system-label-label'
      );

    if (!button) continue;

    const actor =
      game.actors.find(a =>
        sheet.id?.includes(a.id)
      );

    if (!actor) continue;

    /*
     * Refresh visible button name every time this
     * function sees the sheet.
     */
    const props =
      actor.system?.props ?? {};

    const attackName =
      String(
        props.BATTACK2NAME ??
        "ATTACK 2"
      ).trim() || "ATTACK 2";

    if (button.textContent !== attackName) {
        button.textContent = attackName;
      }

   const attackTitle = "";

if (button.title !== attackTitle) {
  button.title = attackTitle;
}
    /*
     * Do not attach another click handler to the
     * same rendered button.
     */
    if (
      button.dataset.v6Attack2Armed === "true"
    ) continue;

    button.dataset.v6Attack2Armed = "true";

    button.style.cursor = "pointer";

    button.onclick = async event => {

      event.preventDefault();
      event.stopPropagation();

      const currentProps =
        actor.system?.props ?? {};


      /* =====================================
         SHIFT+CLICK — CONFIGURE ATTACK
         ===================================== */

      if (event.shiftKey) {

        const currentName =
          String(
            currentProps.BATTACK2NAME ??
            "ATTACK 2"
          ).trim() || "ATTACK 2";

        const currentAttribute =
          String(
            currentProps.BATTACK2ATTRIBUTE ??
            "Nimbleness"
          );

        const currentSkill =
          String(
            currentProps.BATTACK2SKILL ??
            "Brawl"
          );

        const currentDamage =
          Number(
            currentProps.BATTACK2DAMAGE ??
            1
          );

        /*
         * RAW beasts overwhelmingly inflict
         * lethal damage, so undefined defaults
         * to Lethal.
         */
        const currentLethal =
          currentProps.BATTACK2LETHAL !== false &&
          currentProps.BATTACK2LETHAL !== "false";


        /* -----------------------------
           ATTRIBUTE DROPDOWN
           ----------------------------- */

        const attributes = [
          "Muscle",
          "Understanding",
          "Tenacity",
          "Appeal",
          "Nimbleness",
          "Toughness",
          "Senses"
        ];

        const attributeOptions =
          attributes.map(attribute => `
            <option
              value="${attribute}"
              ${
                attribute === currentAttribute
                  ? "selected"
                  : ""
              }
            >
              ${attribute}
            </option>
          `).join("");


        /* -----------------------------
           BEAST SKILL DROPDOWN
           ----------------------------- */

        const skills = [
          {
            key: "Athletics",
            label: "Athletics"
          },
          {
            key: "Brawl",
            label: "Brawl"
          },
          {
            key: "Intimidate",
            label: "Intimidate"
          },
          {
            key: "Notice",
            label: "Notice"
          },
          {
            key: "Stealth",
            label: "Stealth"
          },

          /*
           * Custom skills use their actual
           * displayed names when available.
           */
          {
            key: "Custom1",
            label:
              String(
                currentProps.CustomName1 ??
                "Custom 1"
              ).trim() || "Custom 1"
          },
          {
            key: "Custom2",
            label:
              String(
                currentProps.CustomName2 ??
                "Custom 2"
              ).trim() || "Custom 2"
          },
          {
            key: "Custom3",
            label:
              String(
                currentProps.CustomName3 ??
                "Custom 3"
              ).trim() || "Custom 3"
          },
          {
            key: "Custom4",
            label:
              String(
                currentProps.CustomName4 ??
                "Custom 4"
              ).trim() || "Custom 4"
          }
        ];

        const skillOptions =
          skills.map(skill => `
            <option
              value="${skill.key}"
              ${
                skill.key === currentSkill
                  ? "selected"
                  : ""
              }
            >
              ${foundry.utils.escapeHTML(
                skill.label
              )}
            </option>
          `).join("");


        const result =
          await foundry.applications.api.DialogV2.prompt({

            window: {
              title:
                `${actor.name}: Configure Attack 2`
            },

            content: `
              <div
                style="
                  display:grid;
                  grid-template-columns:100px 1fr;
                  gap:10px;
                  align-items:center;
                  padding:10px;
                "
              >

                <label>
                  <strong>Name:</strong>
                </label>

                <input
                  type="text"
                  name="attackName"
                  value="${foundry.utils.escapeHTML(
                    currentName
                  )}"
                >


                <label>
                  <strong>Attribute:</strong>
                </label>

                <select name="attackAttribute">
                  ${attributeOptions}
                </select>


                <label>
                  <strong>Skill:</strong>
                </label>

                <select name="attackSkill">
                  ${skillOptions}
                </select>


                <label>
                  <strong>Damage:</strong>
                </label>

                <input
                  type="number"
                  name="attackDamage"
                  min="0"
                  step="1"
                  value="${currentDamage}"
                  style="
                    width:70px;
                    text-align:center;
                  "
                >


                <label>
                  <strong>Lethal:</strong>
                </label>

                <input
                  type="checkbox"
                  name="attackLethal"
                  ${currentLethal ? "checked" : ""}
                >

              </div>
            `,

            ok: {
              label: "SAVE",

              callback:
                (event, dialogButton, dialog) => {

                  const root =
                    dialog.element;

                  return {

                    name:
                      root.querySelector(
                        '[name="attackName"]'
                      )?.value.trim() ||
                      "ATTACK 2",

                    attribute:
                      root.querySelector(
                        '[name="attackAttribute"]'
                      )?.value ||
                      "Nimbleness",

                    skill:
                      root.querySelector(
                        '[name="attackSkill"]'
                      )?.value ||
                      "Brawl",

                    damage:
                      Number(
                        root.querySelector(
                          '[name="attackDamage"]'
                        )?.value ?? 0
                      ),

                    lethal:
                      root.querySelector(
                        '[name="attackLethal"]'
                      )?.checked === true
                  };
                }
            }
          });


        if (!result) return;


        const savedDamage =
          Math.max(
            0,
            Math.floor(
              Number(result.damage) || 0
            )
          );


        await actor.update({

          "system.props.BATTACK2NAME":
            result.name,

          "system.props.BATTACK2ATTRIBUTE":
            result.attribute,

          "system.props.BATTACK2SKILL":
            result.skill,

          "system.props.BATTACK2DAMAGE":
            savedDamage,

          "system.props.BATTACK2LETHAL":
            result.lethal
        });


        /*
         * Change the visible steel button
         * immediately instead of waiting for
         * the sheet to rerender.
         */
        if (button.textContent !== result.name) {
              button.textContent = result.name;
            }

         const editToggle =
  		sheet.querySelector(
    		'input[name="system.props.WeaponEdit"]'
  	);

	const savedTitle =
  		editToggle?.checked === true
    		? `${result.name} — Shift+click to configure`
    		: "";

if (button.title !== savedTitle) {
  button.title = savedTitle;
}

        return;
      }


      /* =====================================
         NORMAL CLICK — ROLL ATTACK
         ===================================== */

      const name =
        String(
          currentProps.BATTACK2NAME ??
          "ATTACK 2"
        ).trim() || "ATTACK 2";


      const attributeKey =
        String(
          currentProps.BATTACK2ATTRIBUTE ??
          "Nimbleness"
        );


      const skillKey =
        String(
          currentProps.BATTACK2SKILL ??
          "Brawl"
        );


      const baseDamage =
        Math.max(
          0,
          Number(
            currentProps.BATTACK2DAMAGE ??
            1
          )
        );


      const lethal =
        currentProps.BATTACK2LETHAL !== false &&
        currentProps.BATTACK2LETHAL !== "false";


      const damageType =
        lethal
          ? "L"
          : "N";


      /*
       * Attribute supplies the dice pool.
       */
  const attributeReference =
  currentProps[attributeKey];

const attributeProperty =
  typeof attributeReference === "string" &&
  Object.keys(currentProps).some(
    key =>
      key.toLowerCase() ===
      attributeReference.toLowerCase()
  )
    ? attributeReference
    : attributeKey;

const resolvedAttributeKey =
  Object.keys(currentProps).find(
    key =>
      key.toLowerCase() ===
      String(attributeProperty).toLowerCase()
  ) ??
  attributeProperty;

let pool =
  Number(
    currentProps[resolvedAttributeKey] ??
    0
  );


      /*
       * Attribute values above 5 become
       * automatic Successes, matching the
       * existing V6 Roll Engine behavior.
       */
      let autoSuccesses = 0;

      if (pool > 5) {
        autoSuccesses =
          pool - 5;

        pool = 5;
      }


      /*
       * Selected Beast skill supplies
       * Skill Points.
       */
  const skillReference =
  currentProps[skillKey];

const skillProperty =
  typeof skillReference === "string" &&
  Object.keys(currentProps).some(
    key =>
      key.toLowerCase() ===
      skillReference.toLowerCase()
  )
    ? skillReference
    : skillKey;

const resolvedSkillKey =
  Object.keys(currentProps).find(
    key =>
      key.toLowerCase() ===
      String(skillProperty).toLowerCase()
  ) ??
  skillProperty;

const skill =
  Number(
    currentProps[resolvedSkillKey] ??
    0
  );


      const rollEngine =
        game.macros.getName(
          "V6 Roll Engine"
        );


      if (!rollEngine) {
        ui.notifications.error(
          "V6 Roll Engine macro not found."
        );

        return;
      }


      await rollEngine.execute({

        pool,
        autoSuccesses,

        name,

        skill,

        props: currentProps,

        actorId: actor.id,

        baseDamage,

        damageType
      });
    };
  }
}


/* =========================================
   V6 BEAST — ATTACK 2 STARTUP OBSERVER
   ========================================= */

if (globalThis.v6BeastAttack2Observer) {
  globalThis.v6BeastAttack2Observer.disconnect();
}

globalThis.v6BeastAttack2Observer =
  new MutationObserver(() => {

    v6ArmBeastAttack2();

  });

globalThis.v6BeastAttack2Observer.observe(
  document.body,
  {
    childList: true,
    subtree: true
  }
);

v6ArmBeastAttack2();

	/* =========================================
   V6 CHARACTER — UNARMED COMBAT MENU
   ========================================= */

function v6ArmUnarmedCombat() {

  const sheets =
    v6GetApplicationRoots();

  for (const sheet of sheets) {

    const button =
      sheet.querySelector(
        '[data-key="FIST"] > a.button.custom-system-label-root'
      );

    if (!button) continue;

    const actor =
      game.actors.find(a =>
        sheet.id?.includes(a.id)
      );

    if (!actor) continue;

    const characterTemplate =
      game.actors.getName("Character");

    if (
      !characterTemplate ||
      actor.system?.template !== characterTemplate.id
    ) continue;

    if (
      button.dataset.v6UnarmedArmed === "true"
    ) continue;

    button.dataset.v6UnarmedArmed = "true";

    button.onclick = async event => {

      event.preventDefault();
      event.stopPropagation();
      /* =========================================
         V6 UNARMED — GRAPPLE CONTEXT MENU
         ========================================= */

      const combat = game.combat;

      const combatants = combat
        ? combat.combatants.filter(
            c => c.actorId === actor.id
          )
        : [];

      const combatant = combatants.length === 1
        ? combatants[0]
        : null;

      const grapple = combatant?.getFlag(
        "world", "v6Grapple"
      );

      if (grapple) {

        const partner = combat.combatants.get(
          grapple.partnerId
        );

        const partnerName =
          partner &&
          (game.user.isGM || !partner.hidden)
            ? partner.name
            : "Opponent";

        const isGrappler =
          grapple.role === "grappler";

        const status = isGrappler
          ? `Grappling ${partnerName}`
          : `Grappled by ${partnerName}`;

        const statusElement =
          document.createElement("div");

        statusElement.textContent = status;

        const actions = isGrappler
          ? [
              ["maintain", "MAINTAIN GRIP"],
              ["bearhug", "BEAR HUG"],
              ["slam", "SLAM"],
              ["release", "RELEASE"]
            ]
          : [
              ["escape", "BREAK FREE"],
              ["kick", "KICK"],
              ["headbutt", "HEADBUTT"]
            ];

        await v6RenderDialogFromSheet(
          sheet,
          {
            window: {
              title:
                `${actor.name}: Grapple`
            },

            content: `
              <div style="
                padding:12px;
                text-align:center;
              ">
                <h3 style="color:#d99b35;">
                  <i class="fa-solid fa-link"></i>
                  ${statusElement.innerHTML}
                </h3>
                Choose a grapple maneuver.
              </div>
            `,

            buttons: [
              ...actions.map(([action, label]) => ({
                action,
                label,

                callback: async () => {
/* V6 GRAPPLE — MAINTAIN GRIP */

if (action === "maintain") {

  const currentCombat = game.combat;

  const holder = currentCombat?.combatants.get(
    combatant.id
  );

  const relationship = holder?.getFlag(
    "world", "v6Grapple"
  );

  const opponent = currentCombat?.combatants.get(
    relationship?.partnerId
  );

  const reciprocal = opponent?.getFlag(
    "world", "v6Grapple"
  );

  if (
    currentCombat?.id !== combat.id ||
    relationship?.role !== "grappler" ||
    reciprocal?.role !== "grappled" ||
    reciprocal.partnerId !== holder.id ||
    !relationship.resistanceMessageId ||
    reciprocal.resistanceMessageId !==
      relationship.resistanceMessageId ||
    relationship.resistanceMessageId !==
      grapple.resistanceMessageId
  ) {
    ui.notifications.warn(
      "MAINTAIN GRIP — Grapple no longer valid."
    );
    return;
  }

  const description = document.createElement("div");

  description.textContent =
    holder.hidden || opponent.hidden
      ? "Grapple maintained."
      : `${holder.name} maintains grip on ${opponent.name}.`;

  await ChatMessage.create({
    speaker: holder.hidden
      ? { alias: "Combat" }
      : ChatMessage.getSpeaker({ actor }),
    content: `
      <div style="text-align:center;">
        <h3 style="color:#d99b35;">
          <i class="fa-solid fa-link"></i>
          MAINTAIN GRIP
        </h3>
        ${description.innerHTML}
        <hr>
        Action — No roll required.
      </div>
    `
  });

  console.log("V6 MAINTAIN GRIP — SORK");

  return;
}	
/* V6 GRAPPLE — BEAR HUG */

if (action === "bearhug") {

  const currentCombat = game.combat;

  const holder = currentCombat?.combatants.get(
    combatant.id
  );

  const relationship = holder?.getFlag(
    "world", "v6Grapple"
  );

  const opponent = currentCombat?.combatants.get(
    relationship?.partnerId
  );

  const reciprocal = opponent?.getFlag(
    "world", "v6Grapple"
  );

  if (
    currentCombat?.id !== combat.id ||
    relationship?.role !== "grappler" ||
    reciprocal?.role !== "grappled" ||
    reciprocal.partnerId !== holder.id ||
    !relationship.resistanceMessageId ||
    reciprocal.resistanceMessageId !==
      relationship.resistanceMessageId ||
    relationship.resistanceMessageId !==
      grapple.resistanceMessageId
  ) {
    ui.notifications.warn(
      "BEAR HUG — Grapple no longer valid."
    );
    return;
  }

  const muscle = Number(
    holder.actor?.system.props?.Muscle
  );

  const opponentMuscle = Number(
    opponent.actor?.system.props?.Muscle
  );

  if (
    !Number.isFinite(muscle) ||
    !Number.isFinite(opponentMuscle) ||
    muscle <= 0 ||
    opponentMuscle <= 0
  ) {
    ui.notifications.warn(
      "BEAR HUG — Invalid Muscle value."
    );
    return;
  }

  if (muscle <= opponentMuscle) {
    ui.notifications.warn(
      "BEAR HUG — Opponent is too strong."
    );
    return;
  }

  const description = document.createElement("div");

  description.textContent =
    holder.hidden || opponent.hidden
      ? "Bear hug successful."
      : `${holder.name} crushes ${opponent.name} in a bear hug.`;

  await ChatMessage.create({
    speaker: holder.hidden
      ? { alias: "Combat" }
      : ChatMessage.getSpeaker({ actor }),
    content: `
      <div style="text-align:center;">
        <h3 style="color:#d99b35;">
          <i class="fa-solid fa-link"></i>
          BEAR HUG
        </h3>
        ${description.innerHTML}
        <hr>
        <strong>Damage: ${muscle} N</strong>
        <hr>
        Action — No roll required.
      </div>
    `
  });

  console.log("V6 BEAR HUG — SORK");

  return;
}					
/* V6 GRAPPLE — VOLUNTARY RELEASE */

if (action === "release" || action === "slam") {

  const activeGM = game.users.activeGM;

  if (!activeGM) {
    ui.notifications.warn(
      "RELEASE — An active GM is required."
    );
    return;
  }

  await ChatMessage.create({
    speaker: { alias: "Combat" },
    whisper: [activeGM.id],
    content: "Processing grapple release.",
    flags: {
      world: {
        v6ReleaseRequest: {
          combatId: combat.id,
          holderId: combatant.id,
relationshipId: grapple.resistanceMessageId,
maneuver: action
        }
      }
    }
  });

  return;
}	
/* V6 GRAPPLE — KICK / HEADBUTT */

if (action === "kick" || action === "headbutt") {

  const currentCombat = game.combat;

  const attacker = currentCombat?.combatants.get(
    combatant.id
  );

  const relationship = attacker?.getFlag(
    "world", "v6Grapple"
  );

  const opponent = currentCombat?.combatants.get(
    relationship?.partnerId
  );

  const reciprocal = opponent?.getFlag(
    "world", "v6Grapple"
  );

  if (
    currentCombat?.id !== combat.id ||
    relationship?.role !== "grappled" ||
    reciprocal?.role !== "grappler" ||
    reciprocal.partnerId !== attacker.id ||
    !relationship.resistanceMessageId ||
    reciprocal.resistanceMessageId !==
      relationship.resistanceMessageId ||
    relationship.resistanceMessageId !==
      grapple.resistanceMessageId
  ) {
    ui.notifications.warn(
      "GRAPPLED STRIKE — Grapple no longer valid."
    );
    return;
  }

  const props = actor.system.props;

  const nimbleness = Number(props.Nimbleness ?? 0);
  const muscle = Number(props.Muscle ?? 0);
  const brawl = Number(props.Brawl ?? 0);

  if (
    !Number.isFinite(nimbleness) ||
    !Number.isFinite(muscle) ||
    nimbleness <= 0 ||
    muscle <= 0
  ) {
    ui.notifications.warn(
      "GRAPPLED STRIKE — Invalid attribute."
    );
    return;
  }

  const rollEngine =
    game.macros.getName("V6 Roll Engine");

  if (!rollEngine) {
    ui.notifications.error(
      "V6 Roll Engine not found."
    );
    return;
  }

  const visibleParticipants =
    !attacker.hidden && !opponent.hidden;

  await rollEngine.execute({
    name: action === "kick"
      ? "GRAPPLED KICK"
      : "GRAPPLED HEADBUTT",

    pool: nimbleness,
    skill: brawl,
    baseDamage: muscle,
    damageType: "N",
    props: props,
    actorId: actor.id,

    grappleCombatId:
      visibleParticipants ? combat.id : "",

    grappleAttackerId:
      visibleParticipants ? attacker.id : "",

    grappleDefenderId:
      visibleParticipants ? opponent.id : "",

    grappleRelationshipId:
      visibleParticipants
        ? relationship.resistanceMessageId
        : ""
  });

  return;
}					
if (action === "escape") {

  const props = actor.system.props;

  const muscle = Number(props.Muscle ?? 0);
  const brawl = Number(props.Brawl ?? 0);

  if (muscle <= 0) {
    ui.notifications.warn("Invalid Muscle value.");
    return;
  }

  const rollEngine =
    game.macros.getName("V6 Roll Engine");

  if (!rollEngine) {
    ui.notifications.error("V6 Roll Engine not found.");
    return;
  }

const currentGrapple =
  combatant.getFlag("world", "v6Grapple");

const opponent =
  combat.combatants.get(currentGrapple?.partnerId);

const reciprocal =
  opponent?.getFlag("world", "v6Grapple");

if (
  game.combat?.id !== combat.id ||
  currentGrapple?.role !== "grappled" ||
  !opponent ||
  reciprocal?.role !== "grappler" ||
  reciprocal.partnerId !== combatant.id ||
  reciprocal.resistanceMessageId !==
    currentGrapple.resistanceMessageId
) {
  ui.notifications.warn(
    "BREAK FREE — Grapple relationship no longer valid."
  );
  return;
}

const visibleParticipants =
  !combatant.hidden && !opponent.hidden;

await rollEngine.execute({
  name: "BREAK FREE",
  pool: muscle,
  skill: brawl,
  props: props,
  actorId: actor.id,

  grappleCombatId:
    visibleParticipants ? combat.id : "",

  grappleAttackerId:
    visibleParticipants ? combatant.id : "",

  grappleDefenderId:
    visibleParticipants ? opponent.id : "",

  grappleRelationshipId:
    visibleParticipants
      ? currentGrapple.resistanceMessageId
      : ""
});

  return;
}
                  console.log(
                    "V6 GRAPPLE ACTION — SORK",
                    actor.name,
                    action
                  );

                  ui.notifications.info(
                    `${label} — Interface test`
                  );
                }
              })),

              {
                action: "cancel",
                label: "CANCEL"
              }
            ]
          }
        );

        return;
      }
      await v6RenderDialogFromSheet(
        sheet,
        {
          window: {
            title:
              `${actor.name}: Unarmed Combat`
          },

          content: `
            <div
              style="
                padding:10px;
                text-align:center;
              "
            >
              Choose an unarmed combat maneuver.
            </div>
          `,

          buttons: [
            {
              action: "strike",
              label: "STRIKE",

              callback: async () => {

  const currentProps =
    actor.system?.props ?? {};

  /*
   * Unarmed Strike always uses Brawl.
   * The player chooses Muscle or Nimbleness
   * as the attack Attribute.
   */
  const rollStrike =
    async (attributeKey, attackType = "UNARMED STRIKE") => {

      const resolvedAttributeKey =
        Object.keys(currentProps).find(
          key =>
            key.toLowerCase() ===
            attributeKey.toLowerCase()
        ) ??
        attributeKey;

      let pool =
        Number(
          currentProps[resolvedAttributeKey] ??
          0
        );

      /*
       * Attributes above 5 become
       * automatic successes.
       */
      let autoSuccesses = 0;

      if (pool > 5) {

        autoSuccesses =
          pool - 5;

        pool = 5;
      }

      const resolvedBrawlKey =
        Object.keys(currentProps).find(
          key =>
            key.toLowerCase() ===
            "brawl"
        ) ??
        "Brawl";

      const skill =
        Number(
          currentProps[resolvedBrawlKey] ??
          0
        );

      /*
       * Damage always comes from Muscle,
       * regardless of which Attribute was
       * used to make the attack.
       */
      const resolvedMuscleKey =
        Object.keys(currentProps).find(
          key =>
            key.toLowerCase() ===
            "muscle"
        ) ??
        "Muscle";

      const baseDamage =
        Math.max(
          0,
          Number(
            currentProps[resolvedMuscleKey] ??
            0
          )
        );

      const rollEngine =
        game.macros.getName(
          "V6 Roll Engine"
        );

      if (!rollEngine) {

        ui.notifications.error(
          "V6 Roll Engine macro not found."
        );

        return;
      }

      console.log(
        "V6 UNARMED STRIKE:",
        {
          actor: actor.name,
          attributeKey,
          pool,
          autoSuccesses,
          skill,
          baseDamage
        }
      );

      await rollEngine.execute({

        pool,
        autoSuccesses,

        name:
          attackType,

        skill,

        props:
          currentProps,

        actorId:
          actor.id,

        baseDamage,

        damageType:
          "N"
      });
    };


  await v6RenderDialogFromSheet(
    sheet,
    {
      window: {
        title: `${actor.name}: Unarmed Strike`
      },

      content: `
        <div style="padding:12px;text-align:center;">

          <h3 style="color:#d99b35;">
            Choose Attack Type
          </h3>

          <div style="
            display:flex;
            justify-content:center;
            gap:15px;
            margin:12px 0 20px;
          ">
            <label>
              <input type="radio"
                name="v6-strike-type"
                value="PUNCH" checked>
              PUNCH
            </label>

            <label>
              <input type="radio"
                name="v6-strike-type"
                value="KICK">
              KICK
            </label>

            <label>
              <input type="radio"
                name="v6-strike-type"
                value="HEADBUTT">
              HEADBUTT
            </label>
          </div>

          Choose the Attribute used to attack.

        </div>
      `,

      buttons: [
        {
          action: "muscle",
          label: "MUSCLE + BRAWL",

          callback: async (event, button, dialog) => {
            const attackType =
              dialog.element.querySelector(
                'input[name="v6-strike-type"]:checked'
              )?.value ?? "PUNCH";

            await rollStrike("Muscle", attackType);
          }
        },

        {
          action: "nimbleness",
          label: "NIMBLENESS + BRAWL",

          callback: async (event, button, dialog) => {
            const attackType =
              dialog.element.querySelector(
                'input[name="v6-strike-type"]:checked'
              )?.value ?? "PUNCH";

            await rollStrike("Nimbleness", attackType);
          }
        },

        {
          action: "cancel",
          label: "CANCEL"
        }
      ]
    }
  );
}
            },

            {
  action: "trip",
  label: "TRIP / SHOVE",

  callback: async () => {

    await v6RenderDialogFromSheet(
      sheet,
      {
        window: {
          title:
            `${actor.name}: Trip / Shove`
        },

        content: `
          <div
            style="
              padding:10px;
              text-align:center;
            "
          >
            Choose the maneuver.
          </div>
        `,

        buttons: [
          {
            action: "trip",
            label: "TRIP",

            callback: async () => {

  const currentProps =
    actor.system?.props ?? {};

  const resolvedNimblenessKey =
    Object.keys(currentProps).find(
      key =>
        key.toLowerCase() ===
        "nimbleness"
    ) ??
    "Nimbleness";

  let pool =
    Number(
      currentProps[resolvedNimblenessKey] ??
      0
    );

  /*
   * Attributes above 5 become
   * automatic successes.
   */
  let autoSuccesses = 0;

  if (pool > 5) {

    autoSuccesses =
      pool - 5;

    pool = 5;
  }

  const resolvedBrawlKey =
    Object.keys(currentProps).find(
      key =>
        key.toLowerCase() ===
        "brawl"
    ) ??
    "Brawl";

  const skill =
    Number(
      currentProps[resolvedBrawlKey] ??
      0
    );

  const rollEngine =
    game.macros.getName(
      "V6 Roll Engine"
    );

  if (!rollEngine) {

    ui.notifications.error(
      "V6 Roll Engine macro not found."
    );

    return;
  }

  console.log(
    "V6 UNARMED TRIP:",
    {
      actor: actor.name,
      pool,
      autoSuccesses,
      skill
    }
  );

  await rollEngine.execute({

    pool,
    autoSuccesses,

    name:
      "TRIP",

    skill,

    props:
      currentProps,

    actorId:
      actor.id

  });

}
          },

          {
            action: "shove",
            label: "SHOVE",

            callback: async () => {

  const currentProps =
    actor.system?.props ?? {};

  const resolvedMuscleKey =
    Object.keys(currentProps).find(
      key =>
        key.toLowerCase() ===
        "muscle"
    ) ??
    "Muscle";

  let pool =
    Number(
      currentProps[resolvedMuscleKey] ??
      0
    );

  /*
   * Attributes above 5 become
   * automatic successes.
   */
  let autoSuccesses = 0;

  if (pool > 5) {

    autoSuccesses =
      pool - 5;

    pool = 5;
  }

  const resolvedBrawlKey =
    Object.keys(currentProps).find(
      key =>
        key.toLowerCase() ===
        "brawl"
    ) ??
    "Brawl";

  const skill =
    Number(
      currentProps[resolvedBrawlKey] ??
      0
    );

  const rollEngine =
    game.macros.getName(
      "V6 Roll Engine"
    );

  if (!rollEngine) {

    ui.notifications.error(
      "V6 Roll Engine macro not found."
    );

    return;
  }

  console.log(
    "V6 UNARMED SHOVE:",
    {
      actor: actor.name,
      pool,
      autoSuccesses,
      skill
    }
  );

  await rollEngine.execute({

    pool,
    autoSuccesses,

    name:
      "SHOVE",

    skill,

    props:
      currentProps,

    actorId:
      actor.id

  });

}
          },

          {
            action: "cancel",
            label: "CANCEL"
          }
        ]
      }
    );

  }
},

            {
              action: "grapple",
              label: "GRAPPLE",

              callback: async () => {

  const currentProps =
    actor.system?.props ?? {};

  const resolvedMuscleKey =
    Object.keys(currentProps).find(
      key =>
        key.toLowerCase() ===
        "muscle"
    ) ??
    "Muscle";

  let pool =
    Number(
      currentProps[resolvedMuscleKey] ??
      0
    );

  /*
   * Attributes above 5 become
   * automatic successes.
   */
  let autoSuccesses = 0;

  if (pool > 5) {

    autoSuccesses =
      pool - 5;

    pool = 5;
  }

  const resolvedBrawlKey =
    Object.keys(currentProps).find(
      key =>
        key.toLowerCase() ===
        "brawl"
    ) ??
    "Brawl";

  const skill =
    Number(
      currentProps[resolvedBrawlKey] ??
      0
    );

  const rollEngine =
    game.macros.getName(
      "V6 Roll Engine"
    );

  if (!rollEngine) {

    ui.notifications.error(
      "V6 Roll Engine macro not found."
    );

    return;
  }

  console.log(
    "V6 UNARMED GRAPPLE:",
    {
      actor: actor.name,
      pool,
      autoSuccesses,
      skill
    }
  );

  await rollEngine.execute({

    pool,
    autoSuccesses,

    name:
      "GRAPPLE",

    skill,

    props:
      currentProps,

    actorId:
      actor.id

  });

}
            },

           {
  action: "block",
  label: "DEFEND",

  callback: async () => {
const reactionCandidates = game.combat?.started
  ? game.combat.combatants.filter(c => c.actorId === actor.id)
  : [];

const reactionCombatant = reactionCandidates.length === 1
  ? reactionCandidates[0]
  : null;

const reactionState = reactionCombatant
  ? v6GetReactionState(reactionCombatant)
  : null;

const reactionLights = reactionState ? `
  <div style="text-align:center; padding:8px;">
    <div style="display:flex; justify-content:center;
                gap:8px; margin-bottom:6px;">
      ${Array.from(
        { length: reactionState.maximum },
        (_, i) => `
          <span style="
            display:inline-block;
            width:22px;
            height:22px;
            border-radius:50%;
            border:3px solid #555;
            background:${i < reactionState.remaining
              ? "radial-gradient(circle at 35% 30%, #fff0b0, #ffb52a 45%, #a65a00)"
              : "radial-gradient(circle at 35% 30%, #655039, #302619)"};
            box-shadow:${i < reactionState.remaining
              ? "0 0 9px #ffb52a"
              : "inset 0 0 5px #000"};
          "></span>
        `
      ).join("")}
    </div>
    <strong style="color:#d99b35;">
      ${reactionState.remaining} / ${reactionState.maximum}
      REACTIONS REMAINING
    </strong>
    ${reactionState.remaining === 0
      ? '<p style="color:#d44;"><strong>REACTIONS EXHAUSTED</strong></p>'
      : ""}
  </div>
` : "";
    await v6RenderDialogFromSheet(
      sheet,
      {
        window: {
          title: `${actor.name}: Defend`
        },

        content: `
          <div style="padding:12px;text-align:center;">
		<strong>SELECT DEFENSIVE REACTION</strong>
		${reactionLights}
            <p>Block an unarmed attack or dodge.</p>
          </div>
        `,

        buttons: [
          {
            action: "block",
            label: "BLOCK",
callback: async () => {

  const rollBlock = async (attributeKey) => {

    const props = actor.system.props;

    const rollEngine =
      game.macros.getName("V6 Roll Engine");

    if (!rollEngine) {
      ui.notifications.error(
        "V6 Roll Engine macro not found."
      );
      return;
    }

    await rollEngine.execute({
      pool: Number(props[attributeKey] ?? 0),
      name: "BLOCK",
      skill: Number(props.Brawl ?? 0),
      props,
      actorId: actor.id
    });
  };

  await v6RenderDialogFromSheet(
    sheet,
    {
      window: {
        title: `${actor.name}: Block`
      },

      content: `
        <div style="padding:12px;text-align:center;">
          <strong>SELECT BLOCK ATTRIBUTE</strong>
          <p>Muscle or Nimbleness + Brawl</p>
        </div>
      `,

      buttons: [
        {
          action: "muscle",
          label: "MUSCLE + BRAWL",
          callback: async () => {
            await rollBlock("Muscle");
          }
        },
        {
          action: "nimbleness",
          label: "NIMBLENESS + BRAWL",
          callback: async () => {
            await rollBlock("Nimbleness");
          }
        },
        {
          action: "cancel",
          label: "CANCEL"
        }
      ]
    }
  );
}
          },
          {
            action: "dodge",
            label: "DODGE",
            callback: async () => {

  const props = actor.system.props;

  const skill = Math.max(
    Number(props.Athletics ?? 0),
    Number(props.Brawl ?? 0),
    Number(props.Melee ?? 0)
  );

  const rollEngine =
    game.macros.getName("V6 Roll Engine");

  if (!rollEngine) {
    ui.notifications.error(
      "V6 Roll Engine macro not found."
    );
    return;
  }

  await rollEngine.execute({
    pool: Number(props.Nimbleness ?? 0),
    name: "DODGE",
    skill,
    props,
    actorId: actor.id
  });
}
          },
          {
            action: "cancel",
            label: "CANCEL"
          }
        ]
      }
    );
  }
},

            {
              action: "cancel",
              label: "CANCEL"
            }
          ]
        }
      );
    };
  }
}
	
/* =========================================
   V6 ACTOR IDENTITY SYNC
   Sheet Name / Portrait -> Native Foundry Actor
   ========================================= */

globalThis.v6IdentitySyncing ??=
  new WeakSet();

function v6GetActorIdentity(actor) {

  if (
    !actor ||
    actor.documentName !== "Actor"
  ) return null;

  const props =
    actor.system?.props ?? {};

  const characterTemplate =
    game.actors.getName("Character");

  const vehicleTemplate =
    game.actors.getName("Vehicle");

  const beastTemplate =
    game.actors.getName("Beast");

  const templateId =
    actor.system?.template;

  const isCharacter =
    characterTemplate &&
    templateId === characterTemplate.id;

  const isVehicle =
    vehicleTemplate &&
    templateId === vehicleTemplate.id;

  const isBeast =
    beastTemplate &&
    templateId === beastTemplate.id;

  if (
    !isCharacter &&
    !isVehicle &&
    !isBeast
  ) return null;

  const name =
    String(
      props.chName ?? ""
    ).trim();

  const rawImage =
    isVehicle
      ? props.VPic
      : props.Pic;

  const img =
    typeof rawImage === "string"
      ? rawImage.trim()
      : String(
          rawImage?.path ??
          rawImage?.src ??
          rawImage?.img ??
          ""
        ).trim();

  return {
    name,
    img
  };
}


async function v6SyncActorIdentity(actor) {

  if (
    globalThis.v6IdentitySyncing.has(actor)
  ) return;

  const identity =
    v6GetActorIdentity(actor);

  if (!identity) return;

  const updates = {};

  if (
    identity.name &&
    actor.name !== identity.name
  ) {
    updates.name =
      identity.name;
  }

  if (
    identity.img &&
    actor.img !== identity.img
  ) {
    updates.img =
      identity.img;
  }

  if (
    Object.keys(updates).length === 0
  ) return;

  globalThis.v6IdentitySyncing.add(actor);

  try {

    await actor.update(updates);

    console.log(
      "V6 ACTOR IDENTITY SYNC:",
      identity.name || actor.name
    );

  } finally {

    globalThis.v6IdentitySyncing.delete(actor);

  }
}


/*
 * Keep native Foundry Actor identity synchronized
 * whenever CSB Actor data changes.
 */
Hooks.on(
  "updateActor",
  async actor => {

    await v6SyncActorIdentity(actor);

  }
);

/* V6 GM DASH — LIVE PC, NPC AND VEHICLE HEALTH SYNC */

Hooks.on("updateActor", updatedActor => {

  if (!game.user.isGM) return;

  const dashboard =
    game.actors.getName("GM DASHBOARD");

  if (!dashboard) return;

  const root = dashboard.sheet?.element;

  if (!root) return;

  const props = updatedActor.system?.props ?? {};

  /* V6 PARTY MONITOR — LIVE HEALTH NEEDLE SYNC */

  for (const instrument of root.querySelectorAll(
    ".v6-dash-party-instrument"
  )) {
    if (instrument.dataset.uuid !== updatedActor.uuid) continue;

    const gauge =
      instrument.querySelector(".v6-party-health-gauge");

    if (!gauge) continue;

    v6SetHealthNeedle(
      gauge,
      updatedActor,
      ".v6-party-health-needle"
    );
	  
    /* V6 PARTY MONITOR — LIVE ODOMETER SYNC */

    const odometer =
      instrument.querySelector(".v6-party-health-odometer");

    if (odometer) {
      v6SetHealthOdometer(odometer, updatedActor);
    }	  
    /* V6 PARTY MONITOR — LIVE NON-LETHAL SYNC */

    v6SetNonLethalBar(
      gauge,
      updatedActor,
      ".v6-party-nonlethal-bar"
    );	  
    /* V6 PARTY MONITOR — LIVE FORTUNE SYNC */

    const fortuneLights =
      instrument.querySelectorAll(".v6-party-fortune-light");

    fortuneLights.forEach((light, i) => {

      const src =
        i < Number(props.Fortune ?? 0)
          ? "https://assets.forge-vtt.com/63ec62869bf9f3de79fd12c0/atomic-highway/Fortune/fortune-on.png"
          : "https://assets.forge-vtt.com/63ec62869bf9f3de79fd12c0/atomic-highway/Fortune/fortune-off.png";

      if (light.src !== src) {
        light.src = src;
      }

    });	  
  }
	
  for (const entry of root.querySelectorAll(".v6-dash-pc-entry, .v6-dash-npc-entry, .v6-dash-vehicle-entry")) {

    if (entry.dataset.uuid !== updatedActor.uuid) continue;

    const healthDisplay =
      entry.querySelector(".v6-dash-pc-health, .v6-dash-npc-health, .v6-dash-vehicle-health");

    if (!healthDisplay) continue;

    healthDisplay.textContent =
      `${props.Health ?? 0} / ${props.MAXHEALTH ?? 0}`;
    /* V6 GM DASH — LIVE CONTINUING DAMAGE SYNC */

    const persistentDisplay =
      entry.querySelector(".v6-dash-pc-persistent, .v6-dash-npc-persistent");

    if (persistentDisplay) {
      const persistentDamage = Number(props.PERSISTENTDMG ?? 0);

      persistentDisplay.innerHTML =
        persistentDamage > 0
          ? `<i class="fas fa-fire"></i> ${persistentDamage}`
          : "";

      persistentDisplay.title =
        `Continuing Damage: ${props.PERSISTENTTYPE ?? ""} (${persistentDamage} per round)`;
    }	  
	    /* V6 GM DASH — LIVE PRONE SYNC */

    const proneDisplay =
      entry.querySelector(".v6-dash-pc-prone, .v6-dash-npc-prone");

    if (proneDisplay) {
      proneDisplay.style.visibility =
        props.PRONE ? "visible" : "hidden";
    }  
    /* V6 GM DASH — LIVE NONLETHAL SYNC */

    const nonlethalDisplay =
     entry.querySelector(".v6-dash-pc-nonlethal, .v6-dash-npc-nonlethal");

    if (nonlethalDisplay) {
      const nonlethal = Number(props.NONLETHALDMG ?? 0);

      nonlethalDisplay.textContent =
        nonlethal > 0 ? `+${nonlethal}` : "";
    }	  
    /* V6 GM DASH — LIVE PROTECTION SYNC */

    const protectionDisplay =
     entry.querySelector(".v6-dash-pc-protection, .v6-dash-npc-protection, .v6-dash-vehicle-protection");

    if (protectionDisplay) {
      protectionDisplay.innerHTML =
        `<i class="fas fa-shield-alt"></i> ${
          Number(props.PROTECTION ?? 0)
        }`;
    }
    /* V6 GM DASH — LIVE PC FORTUNE SYNC */

    const fortuneDisplay =
entry.querySelector(".v6-dash-pc-fortune, .v6-dash-npc-fortune");

    if (fortuneDisplay) {
      fortuneDisplay.textContent =
        `F: ${props.Fortune ?? 0}`;
    }

  }

});


/*
 * Synchronize actors that already existed
 * when the world loaded.
 */
for (const actor of game.actors) {

  void v6SyncActorIdentity(actor);

}
	/* =========================================
   V6 ITEM IDENTITY SYNC
   Template Picture -> Native Foundry Item
   ========================================= */

globalThis.v6ItemIdentitySyncing ??=
  new WeakSet();

async function v6SyncItemIdentity(item) {

  if (
    !item ||
    item.documentName !== "Item" ||
    globalThis.v6ItemIdentitySyncing.has(item)
  ) return;

  const rawImage =
    item.system?.props?.pic;

  const img =
    typeof rawImage === "string"
      ? rawImage.trim()
      : String(
          rawImage?.path ??
          rawImage?.src ??
          rawImage?.img ??
          ""
        ).trim();

  if (
    !img ||
    item.img === img
  ) return;

  globalThis.v6ItemIdentitySyncing.add(item);

  try {

    await item.update({
      img
    });

    console.log(
      "V6 ITEM IMAGE SYNC:",
      item.name
    );

  } finally {

    globalThis.v6ItemIdentitySyncing.delete(item);

  }
}


/*
 * Keep native Foundry Item image synchronized
 * whenever CSB Item data changes.
 */
Hooks.on(
  "updateItem",
  async item => {

    await v6SyncItemIdentity(item);

  }
);


/*
 * Synchronize Items that already existed
 * when the world loaded.
 */
for (const item of game.items) {

  void v6SyncItemIdentity(item);

}
 /* =========================================
   AUTO-PRONE / VEHICLE WRECKED AT ZERO HEALTH
   ========================================= */

Hooks.on("updateActor", async (actor, changes) => {

  const characterTemplate =
  game.actors.getName("Character");

  const vehicleTemplate =
    game.actors.getName("Vehicle");

  const isCharacter =
    characterTemplate &&
    actor.system?.template === characterTemplate.id;

  const isVehicle =
    vehicleTemplate &&
    actor.system?.template === vehicleTemplate.id;

  if (!isCharacter && !isVehicle) return;


  const healthWasChanged =
    foundry.utils.hasProperty(
      changes,
      "system.props.Health"
    ) ||
    Object.prototype.hasOwnProperty.call(
      changes,
      "system.props.Health"
    );

  if (!healthWasChanged) return;


  const health =
    Number(actor.system?.props?.Health ?? 0);

  const prone =
    actor.system?.props?.PRONE === true;


  /* CHARACTER:
     Same behavior as before.
     At 0 Health, automatically go prone.
  */

  if (isCharacter) {

    if (health <= 0 && !prone) {
      await actor.update({
        "system.props.PRONE": true
      });
    }

    return;
  }


  /* VEHICLE:
     PRONE means WRECKED / UPSIDE DOWN.
     It is entirely controlled by Health.
  */

  if (isVehicle) {

    const shouldBeWrecked =
      health <= 0;

    if (prone !== shouldBeWrecked) {
      await actor.update({
        "system.props.PRONE": shouldBeWrecked
      });
    }
  }
});


	
	/* =========================================
   V6 EMBEDDED ITEM LINKS
   Open Items as children of their Actor sheet
   ========================================= */

function v6ArmEmbeddedItemLinks(app) {

  const root =
    app?.element;

  if (
    !root ||
    typeof root.querySelector !== "function"
  ) return;

  if (
    root.dataset.v6ItemLinksArmed === "true"
  ) return;

  root.dataset.v6ItemLinksArmed = "true";

  root.addEventListener(
    "click",
    async event => {

      const link =
        event.target?.closest?.(
          ".content-link"
        );

      if (
        !link ||
        !root.contains(link)
      ) return;

      const uuid =
        link.dataset?.uuid ??
        link.getAttribute("data-uuid") ??
        "";

      /*
       * Only take over Item links.
       * Leave Actor, Journal, etc. links alone.
       */
      if (
        !uuid ||
        !/(^|\.)Item\./.test(uuid)
      ) return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      const item =
        await fromUuid(uuid);

      if (
        !item ||
        item.documentName !== "Item"
      ) return;

      const itemSheet =
        item.sheet;

      if (
        !itemSheet ||
        typeof app.renderChild !== "function"
      ) return;

      itemSheet._v6RenderAsChild = true;

      try {

        await app.renderChild(
  itemSheet,
  {
    force: true
  }
);

/*
 * Restore the Item sheet's own default dimensions
 * instead of inheriting the Actor sheet size.
 */
const itemPosition =
  itemSheet.options?.position ?? {};

const itemWidth =
  Number(
    itemPosition.width ??
    itemSheet.position?.width ??
    0
  );

itemSheet.setPosition({
  width:
    Math.max(
      580,
      itemWidth
    ),

  height:
    itemPosition.height ??
    itemSheet.position?.height
});

v6InstallDetachButton(
  itemSheet
);

      } catch (error) {

        itemSheet._v6RenderAsChild = false;

        console.warn(
          "V6 ITEM CHILD RENDER FAILED:",
          item.name,
          error
        );

      }
    },
    true
  );
}
	
	/* =========================================
   V6 AUTO POP-OUT — ACTOR SHEETS TEST
   ========================================= */

Hooks.on("renderApplicationV2", async (app, element) => {

  const actor =
    app.actor ??
    app.document;

  if (
  !actor ||
  actor.documentName !== "Actor"
) return;

  /* TEMPORARY — GM DASH CONSTRUCTION EXEMPTION */

  if (
    game.user.isGM &&
    actor.name === "GM DASH"
  ) return;

  if (
    game.user.isGM &&
    actor.name === "GM DASHBOARD"
  ) {

    if (
      app.element?.ownerDocument === document &&
      typeof app.detachWindow === "function" &&
      !app._v6DashDetaching
    ) {
      app._v6DashDetaching = true;

      try {
        app.setPosition({
          width: 762,
          height: 778
        });
		  
        await app.detachWindow();

        console.log("V6 GM DASHBOARD — POP-OUT");

      } catch (error) {
        console.warn("V6 GM DASHBOARD — POP-OUT FAILED", error);

      } finally {
        app._v6DashDetaching = false;
      }
    }

    /* V6 GM DASH — INITIATIVE CONFIGURATION */

    const v6GetInitiativeMethod = () => {
      return actor.getFlag(
        "world",
        "v6DashInitiativeMethod"
      ) === "randomized"
        ? "randomized"
        : "standard";
    };

    const v6SetInitiativeMethod = async (method) => {
      if (!game.user.isGM) return;

      if (!["standard", "randomized"].includes(method)) {
        return;
      }

      await actor.setFlag(
        "world",
        "v6DashInitiativeMethod",
        method
      );
    };

    /* V6 GM DASH — INITIATIVE COMBATANT COLLECTION */

    const v6CollectInitiativeCombatants = async () => {

      const combatants = [];

      const rosters = [
        {
          type: "PC",
          entries: actor.getFlag("world", "v6DashPCs") ?? [],
          excluded: actor.getFlag("world", "v6DashPCExcluded") ?? []
        },
        {
          type: "NPC",
          entries: actor.getFlag("world", "v6DashNPCs") ?? [],
          excluded: actor.getFlag("world", "v6DashNPCExcluded") ?? []
        }
      ];

      for (const roster of rosters) {

        for (const uuid of roster.entries) {

          if (roster.excluded.includes(uuid)) continue;

          const member = await fromUuid(uuid);

          if (!member) continue;

          combatants.push({
            id: uuid,
            uuid: uuid,
            name: member.name,
            type: roster.type,
            actor: member
          });
        }
      }

      const minors =
        actor.getFlag("world", "v6DashMinors") ?? [];

      for (const saved of minors) {

        if (saved.excluded) continue;

        const member = await fromUuid(saved.uuid);

        if (!member) continue;

        combatants.push({
          id: saved.id,
          uuid: saved.uuid,
          name: saved.number == null
            ? `${member.name} (Legacy)`
            : `${member.name} ${saved.number}`,
          type: "Minor",
          actor: member
        });
      }

      return combatants;
    };
	  
    /* V6 GM DASH — PC DROP */

    /* V6 GM DASH — INITIATIVE BUTTON */

    const initiativeButton =
      app.element?.querySelector('[data-key="DASHINIT"]');

    if (initiativeButton) {

      initiativeButton.onclick = async (event) => {
        event.preventDefault();
        event.stopPropagation();

        if (!game.user.isGM) return;

        /* V6 INITIATIVE — PRIMARY CLICK */
        if (!event.shiftKey) {
          
          const combatants =
            await v6CollectInitiativeCombatants();

          console.log(
            "V6 INITIATIVE —",
            v6GetInitiativeMethod(),
            combatants.length,
            "eligible combatants"
          );

          const initiativeResults =
            combatants.map(member => {
              const props =
                member.actor.system?.props ?? {};

              const nimblenessKey =
                Object.keys(props).find(
                  key => key.toLowerCase() === "nimbleness"
                );

              const nimbleness =
                Number(props[nimblenessKey] ?? NaN);

              /* V6 INITIATIVE — RANDOMIZED DICE */

              const randomized =
                v6GetInitiativeMethod() === "randomized";

              const die = randomized
                ? Math.floor(Math.random() * 6) + 1
                : null;

              return {
                Name: member.name,
                Type: member.type,
                Hidden: member.type === "NPC"
                  ? (actor.getFlag(
                      "world", "v6DashNPCHidden"
                    ) ?? []).includes(member.uuid)
                  : member.type === "Minor"
                    ? (actor.getFlag(
                        "world", "v6DashMinors"
                      ) ?? []).find(
                        item => item.id === member.id
                      )?.hidden === true
                    : false,				  
                Nimbleness: nimbleness,
                ...(randomized ? {
                  Die: die,
                  Total: nimbleness + die
                } : {}),
                ID: member.id,
                UUID: member.uuid
              };
            }).sort((a, b) => {
/* V6 INITIATIVE — RANDOMIZED SORTING */

              if (v6GetInitiativeMethod() === "randomized") {
                const totalDifference =
                  b.Total - a.Total;

                if (totalDifference !== 0) {
                  return totalDifference;
                }

                return b.Nimbleness - a.Nimbleness;
              }
              const nimblenessDifference =
                b.Nimbleness - a.Nimbleness;

              if (nimblenessDifference !== 0) {
                return nimblenessDifference;
              }

              /* V6 INITIATIVE — MAJOR BEFORE MINOR */

              const aMinor = a.Type === "Minor";
              const bMinor = b.Type === "Minor";

              if (aMinor !== bMinor) {
                return aMinor ? 1 : -1;
              }
/* V6 INITIATIVE — PC BEFORE NPC */

              const aPC = a.Type === "PC";
              const bPC = b.Type === "PC";

              if (aPC !== bPC) {
                return aPC ? -1 : 1;
              }
              return 0;
             }).map((member, index, ordered) => {
              /* V6 INITIATIVE — SIMULTANEOUS ACTIONS */

              if (v6GetInitiativeMethod() !== "randomized") {
                return member;
              }

              const tied = ordered.filter(other =>
                other.Total === member.Total &&
                other.Nimbleness === member.Nimbleness
              );

              return {
                ...member,
                Simultaneous: tied.length > 1
                  ? "YES"
                  : ""
              };
            })
          ;

          console.table(initiativeResults);

          /* V6 INITIATIVE — COMBATANT REGISTRATION */

          if (
            initiativeResults.length === 0 &&
            !game.combat
          ) {
            ui.notifications.warn(
              "No eligible combatants."
            );
            return;
          }

          if (app._v6RegisteringCombatants) return;

          app._v6RegisteringCombatants = true;

          try {

            let combat = game.combat;

            if (combat && combat.round > 0) {
              ui.notifications.warn(
                "Combat is already in progress."
              );
              return;
            }
            /* V6 INITIATIVE — ROSTER RECONCILIATION */

            if (combat) {

              const eligibleIds = new Set(
                initiativeResults.map(result => result.ID)
              );

              const obsolete = Array.from(combat.combatants)
                .filter(c => {

                  const entryId = c.getFlag(
                    "world",
                    "v6DashEntryId"
                  );

                  return entryId &&
                    !eligibleIds.has(entryId);

                })
                .map(c => c.id);

              if (obsolete.length > 0) {

                await combat.deleteEmbeddedDocuments(
                  "Combatant",
                  obsolete
                );

                console.log(
                  "V6 INITIATIVE — Removed:",
                  obsolete.length
                );

              }
            }
            const pending = [];

            const registered = new Set(
              Array.from(combat?.combatants ?? [])
                .map(c =>
                  c.getFlag("world", "v6DashEntryId")
                )
                .filter(Boolean)
            );

            for (const result of initiativeResults) {

              if (registered.has(result.ID)) continue;

              const member = await fromUuid(result.UUID);

              if (!member ||
                  member.documentName !== "Actor") {
                continue;
              }

              /* V6 INITIATIVE — ADOPT MANUAL COMBATANT */

              if (combat && result.Type !== "Minor") {

                const existing = Array.from(combat.combatants)
                  .find(c =>
                    c.actorId === member.id &&
                    !c.tokenId &&
                    !c.getFlag("world", "v6DashEntryId")
                  );

                if (existing) {

                  await existing.update({
                    "flags.world.v6DashEntryId": result.ID,
                    "flags.world.v6DashEntryType": result.Type
                  });

                  registered.add(result.ID);

                  console.log(
                    "V6 INITIATIVE — Adopted:",
                    result.Name
                  );

                  continue;
                }
              }
				
              pending.push({
                actorId: member.id,
                name: result.Name,
                hidden: result.Hidden === true,
                flags: {
                  world: {
                    v6DashEntryId: result.ID,
                    v6DashEntryType: result.Type
                  }
                }
              });

              registered.add(result.ID);
            }

            if (pending.length > 0) {

              if (!combat) {
                combat =
                  await CONFIG.Combat.documentClass.create({
                    name: "V6 Encounter"
                  });
              }

              await combat.createEmbeddedDocuments(
                "Combatant",
                pending
              );
            }

            /* V6 INITIATIVE — SCORE ASSIGNMENT */

            if (combat) {

              const scores = new Map(
                initiativeResults.map(result => [
                  result.ID,
                  result.Total ?? result.Nimbleness
                ])
              );

              const updates = [];

              for (const combatant of combat.combatants) {

                const entryId = combatant.getFlag(
                  "world",
                  "v6DashEntryId"
                );

                if (!scores.has(entryId)) continue;

                const score = Number(scores.get(entryId));

                if (!Number.isFinite(score)) continue;

                const result = initiativeResults.find(
                  r => r.ID === entryId
                );

                const simultaneousGroup =
                  result?.Simultaneous === "YES"
                    ? `${result.Total}-${result.Nimbleness}`
                    : null;

                updates.push({
                  _id: combatant.id,
                  initiative: score,
                  flags: {
                    world: {
                      v6DashTurnOrder:
                        initiativeResults.findIndex(
                          result => result.ID === entryId
                        ),
                      v6DashSimultaneousGroup:
                        simultaneousGroup
                    }
                  }
                });
              }

              if (updates.length > 0) {

                await combat.updateEmbeddedDocuments(
                  "Combatant",
                  updates
                );

              }

              console.log(
                "V6 INITIATIVE — Scores assigned:",
                updates.length
              );
            }
			  
            console.log(
              "V6 INITIATIVE — Registered:",
              pending.length
            );

          } finally {
            app._v6RegisteringCombatants = false;
          }			

          return;
        }
		  
        const current = v6GetInitiativeMethod();

        await v6RenderDialogFromSheet(app.element, {
          window: {
            title: "Initiative Configuration"
          },
          content: `
            <p>Select Initiative Method:</p>

            <label>
              <input type="radio"
                     name="v6-initiative-method"
                     value="standard"
                     ${current === "standard" ? "checked" : ""}>
              Standard Initiative
            </label>

            <p></p>

            <label>
              <input type="radio"
                     name="v6-initiative-method"
                     value="randomized"
                     ${current === "randomized" ? "checked" : ""}>
              Randomized Initiative
            </label>
          `,
          buttons: [
            {
              action: "save",
              label: "Save",
              callback: async (event, button, dialog) => {

                const selected =
                  dialog.element.querySelector(
                    'input[name="v6-initiative-method"]:checked'
                  )?.value;

                await v6SetInitiativeMethod(selected);
              }
            },
            {
              action: "cancel",
              label: "Cancel"
            }
          ]
        });
      };
    }
	  
    const pcBox =
      app.element?.querySelector('[data-key="DASHPC"]');

    /* V6 GM DASH — PC ROSTER DISPLAY */

    const v6RenderDashPCs = async () => {

      const box =
        app.element?.querySelector('[data-key="DASHPC"]');

      if (!box) return;

      const savedUuids =
        actor.getFlag("world", "v6DashPCs") ?? [];

      const doc = box.ownerDocument;

      const originalLabel =
        box.querySelector(".custom-system-label-root");

      let list = box.querySelector(".v6-dash-pc-list");

      if (!list) {
        list = doc.createElement("div");
        list.classList.add("v6-dash-pc-list");
        list.style.width = "100%";
        list.style.padding = "0 12px";
        list.style.boxSizing = "border-box";
        box.appendChild(list);
      }

      list.replaceChildren();
		
      for (const uuid of savedUuids) {

        const member = await fromUuid(uuid);

        if (!member) continue;

        const entry = doc.createElement("div");

        entry.classList.add("v6-dash-pc-entry");
        entry.dataset.uuid = uuid;
        entry.style.display = "grid";
        entry.style.gridTemplateColumns =
       "24px minmax(0, 1fr) 40px 24px 32px 44px 60px 48px 40px 24px";
        entry.style.alignItems = "center";
        entry.style.justifyItems = "center";
        entry.style.gap = "8px";
        const memberName = doc.createElement("span");
        memberName.classList.add("v6-dash-pc-name");		 
		memberName.style.justifySelf = "start";
        memberName.textContent = member.name;

        memberName.style.cursor = "pointer";
        memberName.style.textDecoration = "underline";

        memberName.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          const memberSheet = member.sheet;

          if (
            memberSheet &&
            typeof app.renderChild === "function"
          ) {
            memberSheet._v6RenderAsChild = true;

            try {
              await app.renderChild(
                memberSheet,
                { force: true }
              );

              memberSheet.setPosition({
                width: 762,
                height: 778
              });

              v6KillCsbActorChrome(
                memberSheet.element
              );

              v6InstallDetachButton(
                memberSheet
              );

            } catch (error) {
              memberSheet._v6RenderAsChild = false;

              console.warn(
                "V6 DASH — CHILD RENDER FAILED:",
                member.name,
                error
              );
            }

            return;
          }

          memberSheet?.render(true);
        };
		  
        const removeButton = doc.createElement("span");

                removeButton.textContent = "×";
        removeButton.title =
          `Remove ${member.name} from Dashboard`;

        removeButton.style.cursor = "pointer";
        removeButton.style.fontWeight = "bold";
        removeButton.style.fontSize = "21px";
        removeButton.style.color = "#d44";
		removeButton.style.gridColumn = "6";
        removeButton.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          const current =
            actor.getFlag("world", "v6DashPCs") ?? [];

          await actor.setFlag(
            "world",
            "v6DashPCs",
            current.filter(id => id !== uuid)
          );
          const excluded =
            actor.getFlag("world", "v6DashPCExcluded") ?? [];

          await actor.setFlag(
            "world",
            "v6DashPCExcluded",
            excluded.filter(id => id !== uuid)
          );
          await v6RenderDashPCs();
          await v6RenderDashParty();			
        };

        const excludeBox = doc.createElement("input");

        excludeBox.type = "checkbox";
        excludeBox.classList.add("v6-dash-pc-exclude");
        excludeBox.title = "Exclude from encounter";

        excludeBox.checked = (
          actor.getFlag("world", "v6DashPCExcluded") ?? []
        ).includes(uuid);
        memberName.style.opacity =
          excludeBox.checked ? "0.4" : "1";
		  
        excludeBox.onchange = async (event) => {
          event.stopPropagation();

          const current =
            actor.getFlag("world", "v6DashPCExcluded") ?? [];

          const updated = excludeBox.checked
            ? [...new Set([...current, uuid])]
            : current.filter(id => id !== uuid);

          await actor.setFlag(
            "world",
            "v6DashPCExcluded",
            updated
          );
          memberName.style.opacity =
            excludeBox.checked ? "0.4" : "1";
        };

        entry.appendChild(excludeBox);
        entry.appendChild(memberName);
        /* V6 GM DASH — PC HEALTH CONTROL */

        const healthDisplay = doc.createElement("span");

        healthDisplay.classList.add("v6-dash-pc-health");

        const props = member.system?.props ?? {};

        healthDisplay.textContent =
          `${props.Health ?? 0} / ${props.MAXHEALTH ?? 0}`;

        healthDisplay.title = "Open Health Interface";
        healthDisplay.style.cursor = "pointer";
        healthDisplay.style.fontWeight = "bold";
        healthDisplay.style.whiteSpace = "nowrap";

        healthDisplay.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          await v6OpenHealthDialog(
            member,
            app.element
          );
        };

        entry.appendChild(healthDisplay);		
        /* V6 GM DASH — PC FORTUNE DISPLAY */

        const characterTemplate =
          game.actors.getName("Character");

        if (
          characterTemplate &&
          member.system?.template === characterTemplate.id
        ) {
          const fortuneDisplay = doc.createElement("span");

          fortuneDisplay.classList.add("v6-dash-pc-fortune");

          fortuneDisplay.textContent =
            `F: ${props.Fortune ?? 0}`;

          fortuneDisplay.title = "Current Fortune";
          fortuneDisplay.style.fontWeight = "bold";
          fortuneDisplay.style.whiteSpace = "nowrap";

          fortuneDisplay.style.cursor = "pointer";
          fortuneDisplay.title = "Adjust Fortune";

          fortuneDisplay.onclick = async (event) => {
            event.preventDefault();
            event.stopPropagation();

            if (!game.user.isGM) return;

            await v6RenderDialogFromSheet(app.element, {
              window: {
                title: "Adjust Fortune"
              },
              content: `
                <p>Current Fortune:
                  <strong>${Number(member.system.props.Fortune)}</strong>
                </p>
                <label>Amount:</label>
                <input type="number"
                       id="v6-fortune-amount"
                       value="1" min="1" step="1">
              `,
              buttons: [
                {
                  action: "award",
                  label: "Award",
                  callback: async (event, button, dialog) => {
                    const amount = Number(
                      dialog.element.querySelector(
                        "#v6-fortune-amount"
                      )?.value
                    );

                    if (!Number.isSafeInteger(amount) || amount < 1) {
                      ui.notifications.warn("Invalid Fortune amount.");
                      return;
                    }

                    const current = Number(
                      member.system.props.Fortune
                    );

                    await member.update({
					"system.props.Fortune": Math.min(10, current + amount)
                    });
                  }
                },
                {
                  action: "deduct",
                  label: "Deduct",
                  callback: async (event, button, dialog) => {
                    const amount = Number(
                      dialog.element.querySelector(
                        "#v6-fortune-amount"
                      )?.value
                    );

                    if (!Number.isSafeInteger(amount) || amount < 1) {
                      ui.notifications.warn("Invalid Fortune amount.");
                      return;
                    }

                    const current = Number(
                      member.system.props.Fortune
                    );

                    await member.update({
                      "system.props.Fortune":
                        Math.max(0, current - amount)
                    });
                  }
                },
                {
                  action: "cancel",
                  label: "Cancel"
                }
              ]
            });
          };


          entry.appendChild(fortuneDisplay);
        }		  
        entry.appendChild(removeButton);
		          /* V6 GM DASH — PC CONTINUING DAMAGE INDICATOR */

        const persistentDisplay = doc.createElement("span");

        persistentDisplay.classList.add("v6-dash-pc-persistent");
        persistentDisplay.style.gridColumn = "3";
        persistentDisplay.style.color = "#ff5555";
        persistentDisplay.style.fontWeight = "bold";
        persistentDisplay.style.whiteSpace = "nowrap";

        const persistentDamage = Number(props.PERSISTENTDMG ?? 0);

        persistentDisplay.innerHTML =
          persistentDamage > 0
            ? `<i class="fas fa-fire"></i> ${persistentDamage}`
            : "";

        persistentDisplay.title =
          `Continuing Damage: ${props.PERSISTENTTYPE ?? ""} (${persistentDamage} per round)`;

        entry.appendChild(persistentDisplay);
		          /* V6 GM DASH — PC PRONE INDICATOR */

        const proneDisplay = doc.createElement("span");

        proneDisplay.classList.add("v6-dash-pc-prone");
        proneDisplay.style.gridColumn = "4";
        proneDisplay.style.color = "#ffb347";
        proneDisplay.title = "Prone";

        proneDisplay.innerHTML =
          '<i class="fa-solid fa-person-falling" style="transform: rotate(-45deg);"></i>';

        proneDisplay.style.visibility =
          props.PRONE ? "visible" : "hidden";

        entry.appendChild(proneDisplay);
        /* V6 GM DASH — PC NONLETHAL INDICATOR */

        const nonlethalDisplay = doc.createElement("span");

        nonlethalDisplay.classList.add("v6-dash-pc-nonlethal");
        nonlethalDisplay.style.gridColumn = "5";
        nonlethalDisplay.style.color = "#ffb347";
        nonlethalDisplay.style.fontWeight = "bold";
        nonlethalDisplay.title = "Nonlethal Damage";

        const nonlethal = Number(props.NONLETHALDMG ?? 0);

        nonlethalDisplay.textContent =
          nonlethal > 0 ? `+${nonlethal}` : "";

        entry.appendChild(nonlethalDisplay);		  
/* V6 GM DASH — PC PROTECTION INDICATOR */

        const protectionDisplay = doc.createElement("span");

        protectionDisplay.classList.add("v6-dash-pc-protection");
        protectionDisplay.style.gridColumn = "6";
        protectionDisplay.style.fontWeight = "bold";
        protectionDisplay.style.whiteSpace = "nowrap";
        protectionDisplay.title = "Protection";

        protectionDisplay.innerHTML =
          `<i class="fas fa-shield-alt"></i> ${
            Number(props.PROTECTION ?? 0)
          }`;

        entry.appendChild(protectionDisplay);

        healthDisplay.style.gridColumn = "7";
        /* V6 GM DASH — PC REACTION INDICATOR */

        const reactionDisplay = doc.createElement("span");

        reactionDisplay.classList.add("v6-dash-pc-reactions");
        reactionDisplay.style.gridColumn = "8";
        reactionDisplay.style.color = "#70b7ff";
        reactionDisplay.style.fontWeight = "bold";
        reactionDisplay.style.whiteSpace = "nowrap";
        reactionDisplay.title = "Remaining / Maximum Reactions";

        const reactionCandidates = game.combat?.started
          ? game.combat.combatants.filter(
              c => c.actor?.uuid === member.uuid
            )
          : [];

        const reactionState = reactionCandidates.length === 1
          ? v6GetReactionState(reactionCandidates[0])
          : null;

        reactionDisplay.textContent = reactionState
          ? `R:${reactionState.remaining}/${reactionState.maximum}`
          : "";

        entry.appendChild(reactionDisplay);		  
        const fortuneIndicator =
          entry.querySelector(".v6-dash-pc-fortune");

        if (fortuneIndicator) {
          fortuneIndicator.style.gridColumn = "9";
        }
        removeButton.style.gridColumn = "10";
        for (const child of entry.children) {
          child.style.gridRow = "1";
        }
        list.appendChild(entry);
      }

      if (originalLabel) {
        originalLabel.style.display =
          list.childElementCount === 0 ? "" : "none";
      } else if (list.childElementCount === 0) {
        list.textContent = "Drop Player Characters Here";
      }
    };
    /* =========================================
       V6 GM DASH — PARTY MONITOR
       ========================================= */

    const v6RenderDashParty = async () => {

      const box =
        app.element?.querySelector('[data-key="DASHPARTY"]');

      if (!box) return;

      const savedUuids =
        actor.getFlag("world", "v6DashPCs") ?? [];

      const doc = box.ownerDocument;

      let monitor =
        box.querySelector(".v6-dash-party-monitor");

      if (!monitor) {
        monitor = doc.createElement("div");
        monitor.classList.add("v6-dash-party-monitor");

        monitor.style.display = "flex";
        monitor.style.width = "100%";
		monitor.style.alignItems = "flex-start";
        monitor.style.justifyContent = "space-evenly";

        box.appendChild(monitor);
      }

      monitor.replaceChildren();

      for (const uuid of savedUuids) {

        const member = await fromUuid(uuid);

        if (!member) continue;

        const instrument = doc.createElement("div");

        instrument.classList.add("v6-dash-party-instrument");
        instrument.dataset.uuid = uuid;

        /* V6 PARTY MONITOR — PROPORTIONAL SCALING */

        const instrumentScale = Math.min(
          1,
          monitor.clientWidth /
            (Math.max(1, savedUuids.length) * 150)
        );

        instrument.style.flex = "0 0 140px";
        instrument.style.width = "140px";
        instrument.style.zoom = String(instrumentScale);
        instrument.style.minWidth = "0";
        instrument.style.textAlign = "center";

        const name = doc.createElement("div");

        name.classList.add("v6-dash-party-name");
        name.textContent = member.name;
        /* V6 PARTY MONITOR — OPEN ACTOR SHEET */

        name.style.position = "relative";
        name.style.zIndex = "5";
        name.style.cursor = "pointer";
		  
        /* V6 PARTY MONITOR — NAME ALIGNMENT */
        name.style.whiteSpace = "nowrap";
        name.style.overflow = "hidden";
        name.style.textOverflow = "ellipsis";
        name.style.height = "18px";
        name.style.lineHeight = "18px";
        name.title = `${member.name} — Open Actor Sheet`;

        name.onclick = (event) => {
          event.preventDefault();
          event.stopPropagation();

          const entry = Array.from(
            app.element.querySelectorAll(".v6-dash-pc-entry")
          ).find(row => row.dataset.uuid === uuid);

          entry?.querySelector(".v6-dash-pc-name")?.click();
        };
        instrument.appendChild(name);
        /* V6 PARTY MONITOR — HEALTH GAUGE FACE */

        const gauge = doc.createElement("div");

        gauge.classList.add("v6-party-health-gauge");

        gauge.style.position = "relative";
        gauge.style.width = "100%";
        gauge.style.maxWidth = "140px";
        gauge.style.aspectRatio = "1 / 1";
        gauge.style.margin = "0 auto";

        const face = doc.createElement("img");

        face.src = member.system.props.HealthDialFace;

        face.style.position = "absolute";
        face.style.inset = "0";
        face.style.width = "100%";
        face.style.height = "100%";
        face.style.objectFit = "contain";
        face.style.border = "none";

        gauge.appendChild(face);
        /* V6 PARTY MONITOR — NON-LETHAL DAMAGE BAR */

        const nonLethalBar = face.cloneNode(false);

        nonLethalBar.src = member.system.props.NLBar;

        nonLethalBar.classList.add(
          "v6-party-nonlethal-bar"
        );

        gauge.appendChild(nonLethalBar);

        v6SetNonLethalBar(
          gauge,
          member,
          ".v6-party-nonlethal-bar"
        );		  
        /* V6 PARTY MONITOR — NEEDLE AND HUB */

        const needle = face.cloneNode(false);

        needle.src = member.system.props.HealthDialNeedle;
        needle.classList.add("v6-party-health-needle");
        needle.style.transformOrigin = "50% 50%";
        needle.style.transform = "rotate(0deg)";

        gauge.appendChild(needle);

        const hub = face.cloneNode(false);

        hub.src = member.system.props.HealthDialHub;
        hub.classList.add("v6-party-health-hub");

        gauge.appendChild(hub);		
/* V6 PARTY MONITOR — INITIAL HEALTH READING */
        v6SetHealthNeedle(
          gauge,
          member,
          ".v6-party-health-needle"
        );
        /* V6 PARTY MONITOR — HEALTH INTERFACE */

        gauge.style.cursor = "pointer";
        gauge.title = "Open Health Interface";

        gauge.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          if (!game.user.isGM) return;

          await v6OpenHealthDialog(
            member,
            app.element
          );
        };		  
        instrument.appendChild(gauge);		

        /* V6 PARTY MONITOR — HEALTH ODOMETER */

        const odometer = doc.createElement("div");

        odometer.classList.add("v6-party-health-odometer");

        odometer.style.display = "grid";
        odometer.style.gridTemplateColumns =
          "repeat(3, 22px) 12px repeat(3, 22px)";
        odometer.style.columnGap = "3px";
        odometer.style.alignItems = "center";
        odometer.style.width = "162px";
        odometer.style.margin = "-78px auto 0";
        odometer.style.zoom = "0.7";

        const drumKeys = [
          "HEALTHODO100",
          "HEALTHODO10",
          "HEALTHODO",
          null,
          "HEALTHODO100MAX",
          "HEALTHODO10MAX",
          "HEALTHODOMAX"
        ];

        for (const key of drumKeys) {

          const drum = doc.createElement("div");

          if (key) {
            drum.dataset.key = key;
          } else {
            drum.textContent = "/";
          }

          odometer.appendChild(drum);
        }

        instrument.appendChild(odometer);

        /* V6 PARTY MONITOR — INITIAL ODOMETER READING */
        v6SetHealthOdometer(odometer, member);
        /* V6 PARTY MONITOR — FORTUNE LIGHT BANK */

        const characterTemplate =
          game.actors.getName("Character");

        if (
          characterTemplate &&
          member.system?.template === characterTemplate.id
        ) {

          const fortuneBank = doc.createElement("div");

          fortuneBank.classList.add(
            "v6-party-fortune-bank"
          );

          fortuneBank.style.display = "grid";
          fortuneBank.style.gridTemplateColumns =
            "repeat(5, 48px)";
          fortuneBank.style.gap = "5px";
          fortuneBank.style.width = "260px";
          fortuneBank.style.margin = "24px auto 0";
          fortuneBank.style.zoom = "0.4";

          for (let i = 0; i < 10; i++) {

            const light = doc.createElement("img");

            light.classList.add(
              "v6-party-fortune-light"
            );

            light.src =
              i < Number(member.system.props.Fortune ?? 0)
                ? "https://assets.forge-vtt.com/63ec62869bf9f3de79fd12c0/atomic-highway/Fortune/fortune-on.png"
                : "https://assets.forge-vtt.com/63ec62869bf9f3de79fd12c0/atomic-highway/Fortune/fortune-off.png";

            light.style.width = "48px";
            light.style.height = "48px";
            light.style.objectFit = "contain";
            light.style.border = "none";

            fortuneBank.appendChild(light);
          }

          /* V6 PARTY MONITOR — QUICK FORTUNE AWARD */

          fortuneBank.style.position = "relative";
          fortuneBank.style.zIndex = "5";
          fortuneBank.style.cursor = "pointer";
          fortuneBank.title =
            "Click: Award 1 Fortune | Shift+Click: Deduct 1 Fortune";

          fortuneBank.onclick = async (event) => {
            event.preventDefault();
            event.stopPropagation();

            if (!game.user.isGM) return;

            const current =
              Number(member.system.props.Fortune ?? 0);

            const adjustment = event.shiftKey ? -1 : 1;

            const next =
              Math.max(0, Math.min(10, current + adjustment));

            if (next === current) return;

            await member.update({
              "system.props.Fortune": next
            });
          };			
          instrument.appendChild(fortuneBank);
        }
        monitor.appendChild(instrument);
      }

      /* V6 PARTY MONITOR — EMPTY LABEL */
      const originalLabel =
        box.querySelector(".custom-system-label-root");

      if (originalLabel) {
        originalLabel.style.display =
          monitor.childElementCount > 0 ? "none" : "";
      }		
    };

    await v6RenderDashParty();
    await v6RenderDashPCs();
	  
    if (pcBox && !pcBox._v6DropArmed) {

      pcBox._v6DropArmed = true;

      pcBox.addEventListener("dragover", event => {
        event.preventDefault();
      });

      pcBox.addEventListener("drop", async event => {

        event.preventDefault();
        event.stopPropagation();

        const data =
          foundry.applications.ux.TextEditor
            .implementation
            .getDragEventData(event);

        if (data.type !== "Actor" || !data.uuid) return;

        const droppedActor = await fromUuid(data.uuid);

        if (!droppedActor) return;

        const allowed = ["Character", "Beast"].some(name => {
          const template = game.actors.getName(name);

          return template &&
            droppedActor.system?.template === template.id;
        });

        if (!allowed) {
          ui.notifications.warn("Only Characters and Beasts belong here.");
          return;
        }
        const npcs =
          actor.getFlag("world", "v6DashNPCs") ?? [];

        if (npcs.includes(data.uuid)) {
          ui.notifications.warn(
            `${droppedActor.name} is already registered under NPCs.`
          );
          return;
        }

        const minors =
          actor.getFlag("world", "v6DashMinors") ?? [];

        if (minors.some(entry => entry.uuid === data.uuid)) {
          ui.notifications.warn(
            `${droppedActor.name} is already registered under Minor NPCs.`
          );
          return;
        }
		  
        const current =
          actor.getFlag("world", "v6DashPCs") ?? [];

        if (current.includes(data.uuid)) {
          ui.notifications.warn("Actor already on Dashboard.");
          return;
        }

        await actor.setFlag(
          "world",
          "v6DashPCs",
          [...current, data.uuid]
        );

        ui.notifications.info(
          `${droppedActor.name} added to Dashboard.`
        );

        console.log("V6 DASH — PC STORED:", droppedActor.name);
        await v6RenderDashPCs();
        await v6RenderDashParty();
      });
    }
    /* V6 GM DASH — NPC DROP */

    const npcBox =
      app.element?.querySelector('[data-key="DASHNPC"]');

	  
    /* V6 GM DASH — NPC ROSTER DISPLAY */

    const v6RenderDashNPCs = async () => {

      const box =
        app.element?.querySelector('[data-key="DASHNPC"]');

      if (!box) return;

      const savedUuids =
        actor.getFlag("world", "v6DashNPCs") ?? [];

      const doc = box.ownerDocument;

      const originalLabel =
        box.querySelector(".custom-system-label-root");

      let list = box.querySelector(".v6-dash-npc-list");

      if (!list) {
        list = doc.createElement("div");
        list.classList.add("v6-dash-npc-list");
		list.style.width = "100%";
		list.style.padding = "12px";
		list.style.boxSizing = "border-box";
		list.style.alignSelf = "flex-start";  
        box.appendChild(list);
      }

      list.replaceChildren();

      for (const uuid of savedUuids) {

        const member = await fromUuid(uuid);

        if (!member) continue;

        const entry = doc.createElement("div");

        entry.classList.add("v6-dash-npc-entry");
        entry.dataset.uuid = uuid;
        entry.style.display = "grid";
		entry.style.gridTemplateColumns =
  		"24px 24px minmax(0, 1fr) 40px 24px 32px 44px 60px 48px 40px 24px";
		entry.style.gap = "8px";
		entry.style.alignItems = "center";
		entry.style.justifyItems = "center";

        const memberName = doc.createElement("span");
        memberName.textContent = member.name;

        memberName.style.cursor = "pointer";
        memberName.style.textDecoration = "underline";

        memberName.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          const memberSheet = member.sheet;

          if (
            memberSheet &&
            typeof app.renderChild === "function"
          ) {
            memberSheet._v6RenderAsChild = true;

            try {
              await app.renderChild(
                memberSheet,
                { force: true }
              );

              memberSheet.setPosition({
                width: 762,
                height: 778
              });

              v6KillCsbActorChrome(
                memberSheet.element
              );

              v6InstallDetachButton(
                memberSheet
              );

            } catch (error) {
              memberSheet._v6RenderAsChild = false;

              console.warn(
                "V6 DASH — CHILD RENDER FAILED:",
                member.name,
                error
              );
            }

            return;
          }

          memberSheet?.render(true);
        };

        const removeButton = doc.createElement("span");

        removeButton.textContent = "×";
        removeButton.title =
          `Remove ${member.name} from Dashboard`;

        removeButton.style.cursor = "pointer";
        removeButton.style.fontWeight = "bold";
		removeButton.style.fontSize = "21px";
        removeButton.style.color = "#d44";
        removeButton.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          const current =
            actor.getFlag("world", "v6DashNPCs") ?? [];

          await actor.setFlag(
            "world",
            "v6DashNPCs",
            current.filter(id => id !== uuid)
          );
          const excluded =
            actor.getFlag("world", "v6DashNPCExcluded") ?? [];

          await actor.setFlag(
            "world",
            "v6DashNPCExcluded",
            excluded.filter(id => id !== uuid)
          );
          const hidden =
            actor.getFlag("world", "v6DashNPCHidden") ?? [];

          await actor.setFlag(
            "world",
            "v6DashNPCHidden",
            hidden.filter(id => id !== uuid)
          );
			await v6RenderDashNPCs();
        };

        const excludeBox = doc.createElement("input");

        excludeBox.type = "checkbox";
        excludeBox.classList.add("v6-dash-npc-exclude");
        excludeBox.title = "Exclude from encounter";

        excludeBox.checked = (
          actor.getFlag("world", "v6DashNPCExcluded") ?? []
        ).includes(uuid);
        memberName.style.opacity =
          excludeBox.checked ? "0.4" : "1";

        excludeBox.onchange = async (event) => {
          event.stopPropagation();

          const current =
            actor.getFlag("world", "v6DashNPCExcluded") ?? [];

          const updated = excludeBox.checked
            ? [...new Set([...current, uuid])]
            : current.filter(id => id !== uuid);

          await actor.setFlag(
            "world",
            "v6DashNPCExcluded",
            updated
          );
          memberName.style.opacity =
            excludeBox.checked ? "0.4" : "1";
        };

        entry.appendChild(excludeBox);
        entry.appendChild(memberName);
        /* V6 GM DASH — NPC VISIBILITY CONTROL */

        const visibilityButton = doc.createElement("span");

        visibilityButton.classList.add(
          "v6-dash-npc-visibility"
        );

        visibilityButton.innerHTML =
          '<i class="fas fa-eye"></i>';

        visibilityButton.title =
          "Toggle encounter visibility";

        visibilityButton.style.cursor = "pointer";
        visibilityButton.style.flexShrink = "0";
                const v6RefreshVisibility = () => {

          const hidden = (
            actor.getFlag("world", "v6DashNPCHidden") ?? []
          ).includes(uuid);

          visibilityButton.dataset.hidden =
            String(hidden);

          visibilityButton.innerHTML = hidden
            ? '<i class="fas fa-eye-slash"></i>'
            : '<i class="fas fa-eye"></i>';

          visibilityButton.title = hidden
            ? "Hidden from players"
            : "Visible to players";
        };

        v6RefreshVisibility();

        visibilityButton.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          if (!game.user.isGM) return;
          if (app._v6NPCVisibilitySaving) return;

          app._v6NPCVisibilitySaving = true;

          try {
            const current =
              actor.getFlag("world", "v6DashNPCHidden") ?? [];

            const updated = current.includes(uuid)
              ? current.filter(id => id !== uuid)
              : [...new Set([...current, uuid])];

            await actor.setFlag(
              "world",
              "v6DashNPCHidden",
              updated
            );

            v6RefreshVisibility();

          } finally {
            app._v6NPCVisibilitySaving = false;
          }
        };
        entry.appendChild(visibilityButton);
		  
        /* V6 GM DASH — NPC HEALTH CONTROL */

        const healthDisplay = doc.createElement("span");

        healthDisplay.classList.add("v6-dash-npc-health");

        const props = member.system?.props ?? {};

        healthDisplay.textContent =
          `${props.Health ?? 0} / ${props.MAXHEALTH ?? 0}`;

        healthDisplay.title = "Open Health Interface";
        healthDisplay.style.cursor = "pointer";
        healthDisplay.style.fontWeight = "bold";
        healthDisplay.style.whiteSpace = "nowrap";

        healthDisplay.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          await v6OpenHealthDialog(
            member,
            app.element
          );
        };

        entry.appendChild(healthDisplay);
         /* V6 GM DASH — NPC FORTUNE DISPLAY */

        const characterTemplate =
          game.actors.getName("Character");

        if (
          characterTemplate &&
          member.system?.template === characterTemplate.id
        ) {
          const fortuneDisplay = doc.createElement("span");

          fortuneDisplay.classList.add("v6-dash-npc-fortune");

          fortuneDisplay.textContent =
            `F: ${props.Fortune ?? 0}`;

          fortuneDisplay.title = "Current Fortune";
          fortuneDisplay.style.fontWeight = "bold";
          fortuneDisplay.style.whiteSpace = "nowrap";
          fortuneDisplay.style.cursor = "pointer";
          fortuneDisplay.title = "Adjust Fortune";

          fortuneDisplay.onclick = async (event) => {
            event.preventDefault();
            event.stopPropagation();

            if (!game.user.isGM) return;

            await v6RenderDialogFromSheet(app.element, {
              window: {
                title: "Adjust Fortune"
              },
              content: `
                <p>Current Fortune:
                  <strong>${Number(member.system.props.Fortune)}</strong>
                </p>
                <label>Amount:</label>
                <input type="number"
                       id="v6-fortune-amount"
                       value="1" min="1" step="1">
              `,
              buttons: [
                {
                  action: "award",
                  label: "Award",
                  callback: async (event, button, dialog) => {
                    const amount = Number(
                      dialog.element.querySelector(
                        "#v6-fortune-amount"
                      )?.value
                    );

                    if (!Number.isSafeInteger(amount) || amount < 1) {
                      ui.notifications.warn("Invalid Fortune amount.");
                      return;
                    }

                    const current = Number(
                      member.system.props.Fortune
                    );

                    await member.update({
                      "system.props.Fortune":
                        Math.min(10, current + amount)
                    });
                  }
                },
                {
                  action: "deduct",
                  label: "Deduct",
                  callback: async (event, button, dialog) => {
                    const amount = Number(
                      dialog.element.querySelector(
                        "#v6-fortune-amount"
                      )?.value
                    );

                    if (!Number.isSafeInteger(amount) || amount < 1) {
                      ui.notifications.warn("Invalid Fortune amount.");
                      return;
                    }

                    const current = Number(
                      member.system.props.Fortune
                    );

                    await member.update({
                      "system.props.Fortune":
                        Math.max(0, current - amount)
                    });
                  }
                },
                {
                  action: "cancel",
                  label: "Cancel"
                }
              ]
            });
          };
          entry.appendChild(fortuneDisplay);
        }
        entry.appendChild(removeButton);
        /* V6 GM DASH — NPC INDICATORS */

        entry.children[0].style.gridColumn = "1";

        visibilityButton.style.gridColumn = "2";

        memberName.style.gridColumn = "3";
        memberName.style.justifySelf = "start";

        function addNPCIndicator(column, className, color, html, title) {

          const display = doc.createElement("span");

          display.classList.add(className);
          display.style.gridColumn = String(column);
          display.style.color = color;
          display.style.fontWeight = "bold";
          display.style.whiteSpace = "nowrap";
          display.innerHTML = html;
          display.title = title;

          entry.appendChild(display);

          return display;
        }

        /* CONTINUING DAMAGE */

        const persistentDamage =
          Number(props.PERSISTENTDMG ?? 0);

        addNPCIndicator(
          4,
          "v6-dash-npc-persistent",
          "#ff5555",
          persistentDamage > 0
            ? `<i class="fas fa-fire"></i> ${persistentDamage}`
            : "",
          `Continuing Damage: ${props.PERSISTENTTYPE ?? ""} (${persistentDamage} per round)`
        );

        /* PRONE */

        addNPCIndicator(
          5,
          "v6-dash-npc-prone",
          "#ffb347",
          '<i class="fa-solid fa-person-falling" style="transform:rotate(-45deg)"></i>',
          "Prone"
        ).style.visibility = props.PRONE
          ? "visible"
          : "hidden";

        /* NONLETHAL DAMAGE */

        const nonlethalDamage =
          Number(props.NONLETHALDMG ?? 0);

        addNPCIndicator(
          6,
          "v6-dash-npc-nonlethal",
          "#ffb347",
          nonlethalDamage > 0
            ? `+${nonlethalDamage}`
            : "",
          "Nonlethal Damage"
        );

        /* PROTECTION */

        addNPCIndicator(
          7,
          "v6-dash-npc-protection",
          "inherit",
          `<i class="fas fa-shield-alt"></i> ${Number(props.PROTECTION ?? 0)}`,
          "Protection"
        );

        /* HEALTH */

        healthDisplay.style.gridColumn = "8";

        /* REACTIONS */

        const reactionCandidates = game.combat?.started
          ? game.combat.combatants.filter(
              c => c.actor?.uuid === member.uuid
            )
          : [];

        const reactionState = reactionCandidates.length === 1
          ? v6GetReactionState(reactionCandidates[0])
          : null;

        addNPCIndicator(
          9,
          "v6-dash-npc-reactions",
          "#70b7ff",
          reactionState
            ? `R:${reactionState.remaining}/${reactionState.maximum}`
            : "",
          "Remaining / Maximum Reactions"
        );

        /* FORTUNE */

        const fortuneIndicator =
          entry.querySelector(".v6-dash-npc-fortune");

        if (fortuneIndicator) {
          fortuneIndicator.style.gridColumn = "10";
        }

        /* REMOVE */

        removeButton.style.gridColumn = "11";

        for (const child of entry.children) {
          child.style.gridRow = "1";
        }
		  
        list.appendChild(entry);
      }

      if (originalLabel) {
        originalLabel.style.display =
          list.childElementCount === 0 ? "" : "none";
      } else if (list.childElementCount === 0) {
        list.textContent = "Drop NPCs Here";
      }
    };

    await v6RenderDashNPCs();


	
    if (npcBox && !npcBox._v6DropArmed) {

      npcBox._v6DropArmed = true;

      npcBox.addEventListener("dragover", event => {
        event.preventDefault();
      });

      npcBox.addEventListener("drop", async event => {

        event.preventDefault();
        event.stopPropagation();

        const data =
          foundry.applications.ux.TextEditor
            .implementation
            .getDragEventData(event);

        if (data.type !== "Actor" || !data.uuid) return;

        const droppedActor = await fromUuid(data.uuid);

        if (!droppedActor) return;

        const allowed = ["Character", "Beast"].some(name => {
          const template = game.actors.getName(name);

          return template &&
            droppedActor.system?.template === template.id;
        });

        if (!allowed) {
          ui.notifications.warn("Only Characters and Beasts belong here.");
          return;
        }

        const pcs =
          actor.getFlag("world", "v6DashPCs") ?? [];

        if (pcs.includes(data.uuid)) {
          ui.notifications.warn(
            `${droppedActor.name} is already registered under PCs.`
          );
          return;
        }
        const minors =
          actor.getFlag("world", "v6DashMinors") ?? [];

        if (minors.some(entry => entry.uuid === data.uuid)) {
          ui.notifications.warn(
            `${droppedActor.name} is already registered under Minor NPCs.`
          );
          return;
        }
		  
        const current =
          actor.getFlag("world", "v6DashNPCs") ?? [];

        if (current.includes(data.uuid)) {
          ui.notifications.warn("Actor already registered under NPCs.");
          return;
        }

        await actor.setFlag(
          "world",
          "v6DashNPCs",
          [...current, data.uuid]
        );

        ui.notifications.info(
          `${droppedActor.name} added to NPCs.`
        );

        console.log("V6 DASH — NPC STORED:", droppedActor.name);

		await v6RenderDashNPCs();
		  
      });
    }	  

    /* V6 GM DASH — MINOR NPC DROP */

    const minorBox =
      app.element?.querySelector('[data-key="DASHMINOR"]');
    /* V6 GM DASH — MINOR NPC ROSTER DISPLAY */

    const v6RenderDashMinors = async () => {

      const box =
        app.element?.querySelector('[data-key="DASHMINOR"]');

      if (!box) return;

      const savedEntries =
        actor.getFlag("world", "v6DashMinors") ?? [];

      const doc = box.ownerDocument;

      const originalLabel =
        box.querySelector(".custom-system-label-root");

    let list = box.querySelector(".v6-dash-minor-list");

      if (!list) {
        list = doc.createElement("div");
        list.classList.add("v6-dash-minor-list");
        list.style.width = "100%";
        list.style.padding = "12px";
        list.style.boxSizing = "border-box";
        list.style.alignSelf = "flex-start";
        box.appendChild(list);
      }

      list.replaceChildren();

      for (const saved of savedEntries) {

        const member = await fromUuid(saved.uuid);

        if (!member) continue;

        const entry = doc.createElement("div");

        entry.classList.add("v6-dash-minor-entry");
        entry.dataset.id = saved.id;
        entry.dataset.uuid = saved.uuid;
        entry.style.display = "grid";
        entry.style.gridTemplateColumns =
          "24px 24px minmax(0, 1fr) 24px 44px 48px 24px";
        entry.style.alignItems = "center";
        entry.style.gap = "6px";
        entry.style.width = "100%";
        entry.style.boxSizing = "border-box";
        const memberName = doc.createElement("span");

        memberName.textContent =
          saved.number == null
            ? `${member.name} (Legacy)`
            : `${member.name} ${saved.number}`;

        memberName.style.cursor = "pointer";
        memberName.style.textDecoration = "underline";

        memberName.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          const memberSheet = member.sheet;

          if (
            memberSheet &&
            typeof app.renderChild === "function"
          ) {
            memberSheet._v6RenderAsChild = true;

            try {
              await app.renderChild(
                memberSheet,
                { force: true }
              );

              memberSheet.setPosition({
                width: 762,
                height: 778
              });

              v6KillCsbActorChrome(
                memberSheet.element
              );

              v6InstallDetachButton(
                memberSheet
              );

            } catch (error) {
              memberSheet._v6RenderAsChild = false;

              console.warn(
                "V6 DASH — CHILD RENDER FAILED:",
                member.name,
                error
              );
            }

            return;
          }

          memberSheet?.render(true);
        };

        const removeButton = doc.createElement("span");

        removeButton.textContent = "×";
        removeButton.title =
          `Remove ${memberName.textContent} from Dashboard`;

        removeButton.style.cursor = "pointer";
        removeButton.style.fontWeight = "bold";
        removeButton.style.fontSize = "21px";
        removeButton.style.color = "#d44";

        removeButton.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          const current =
            actor.getFlag("world", "v6DashMinors") ?? [];

          await actor.setFlag(
            "world",
            "v6DashMinors",
            current.filter(item => item.id !== saved.id)
          );

          await v6RenderDashMinors();
        };

        const excludeBox = doc.createElement("input");

        excludeBox.type = "checkbox";
        excludeBox.classList.add("v6-dash-minor-exclude");
        excludeBox.title = "Exclude from encounter";

        excludeBox.checked = saved.excluded === true;

        memberName.style.opacity =
          excludeBox.checked ? "0.4" : "1";

        excludeBox.onchange = async (event) => {
          event.stopPropagation();

          const current =
            actor.getFlag("world", "v6DashMinors") ?? [];

          const updated = current.map(item =>
            item.id === saved.id
              ? { ...item, excluded: excludeBox.checked }
              : item
          );

          await actor.setFlag(
            "world",
            "v6DashMinors",
            updated
          );

          memberName.style.opacity =
            excludeBox.checked ? "0.4" : "1";
        };

        entry.appendChild(excludeBox);
        entry.appendChild(memberName);
        /* V6 GM DASH — MINOR VISIBILITY CONTROL */

        const visibilityButton = doc.createElement("span");

        visibilityButton.classList.add(
          "v6-dash-minor-visibility"
        );

        visibilityButton.innerHTML =
          '<i class="fas fa-eye"></i>';

        visibilityButton.title =
          "Toggle encounter visibility";

        visibilityButton.style.cursor = "pointer";
        visibilityButton.style.flexShrink = "0";

        const v6RefreshVisibility = () => {

          const current =
            actor.getFlag("world", "v6DashMinors") ?? [];

          const hidden = current.find(
            item => item.id === saved.id
          )?.hidden === true;

          visibilityButton.dataset.hidden =
            String(hidden);

          visibilityButton.innerHTML = hidden
            ? '<i class="fas fa-eye-slash"></i>'
            : '<i class="fas fa-eye"></i>';

          visibilityButton.title = hidden
            ? "Hidden from players"
            : "Visible to players";
        };

        v6RefreshVisibility();

        visibilityButton.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          if (!game.user.isGM) return;
          if (app._v6MinorVisibilitySaving) return;

          app._v6MinorVisibilitySaving = true;

          try {
            const current =
              actor.getFlag("world", "v6DashMinors") ?? [];

            const updated = current.map(item =>
              item.id === saved.id
                ? { ...item, hidden: item.hidden !== true }
                : item
            );

            await actor.setFlag(
              "world",
              "v6DashMinors",
              updated
            );

            v6RefreshVisibility();

          } finally {
            app._v6MinorVisibilitySaving = false;
          }
        };
		  
        entry.appendChild(visibilityButton);		  
        entry.appendChild(removeButton);
		        /* V6 GM DASH — MINOR NPC INDICATORS */

        excludeBox.style.gridColumn = "1";
        visibilityButton.style.gridColumn = "2";
        memberName.style.gridColumn = "3";
        removeButton.style.gridColumn = "7";

        const props = member.system?.props ?? {};

        const combatant = game.combat?.started
          ? Array.from(game.combat.combatants).find(c =>
              c.getFlag("world", "v6DashEntryId") === saved.id
            )
          : null;

        function addMinorIndicator(column, className, color, html, title) {
          const display = doc.createElement("span");

          display.classList.add(className);
          display.style.gridColumn = String(column);
          display.style.color = color;
          display.style.fontWeight = "bold";
          display.style.whiteSpace = "nowrap";
          display.innerHTML = html;
          display.title = title;

          entry.appendChild(display);
          return display;
        }

        /* PRONE */

        const prone =
          combatant?.getFlag("world", "v6Prone") === true;

        addMinorIndicator(
          4,
          "v6-dash-minor-prone",
          "#ffb347",
          '<i class="fa-solid fa-person-falling" style="transform:rotate(-45deg)"></i>',
          "Prone"
        ).style.visibility = prone ? "visible" : "hidden";

        /* PROTECTION */

        addMinorIndicator(
          5,
          "v6-dash-minor-protection",
          "inherit",
          `<i class="fas fa-shield-alt"></i> ${Number(props.PROTECTION ?? 0)}`,
          "Protection"
        );

        /* REACTIONS */

        const reactionState = combatant
          ? v6GetReactionState(combatant)
          : null;

        addMinorIndicator(
          6,
          "v6-dash-minor-reactions",
          "#70b7ff",
          reactionState
            ? `R:${reactionState.remaining}/${reactionState.maximum}`
            : "",
          "Remaining / Maximum Reactions"
        );

        for (const child of entry.children) {
          child.style.gridRow = "1";
          child.style.justifySelf =
            child === memberName ? "start" : "center";
        }
        list.appendChild(entry);
      }

      if (originalLabel) {
        originalLabel.style.display =
          list.childElementCount === 0 ? "" : "none";
      } else if (list.childElementCount === 0) {
        list.textContent = "Drop Minor NPCs Here";
      }
    };

    await v6RenderDashMinors();
    if (minorBox && !minorBox._v6DropArmed) {

      minorBox._v6DropArmed = true;

      minorBox.addEventListener("dragover", event => {
        event.preventDefault();
      });

      minorBox.addEventListener("drop", async event => {

        event.preventDefault();
        event.stopPropagation();

        const data =
          foundry.applications.ux.TextEditor
            .implementation
            .getDragEventData(event);

        if (data.type !== "Actor" || !data.uuid) return;

        const droppedActor = await fromUuid(data.uuid);

        if (!droppedActor) return;

        const allowed = ["Character", "Beast"].some(name => {
          const template = game.actors.getName(name);

          return template &&
            droppedActor.system?.template === template.id;
        });

        if (!allowed) {
          ui.notifications.warn(
            "Only Characters and Beasts belong here."
          );
          return;
        }

        const pcs =
          actor.getFlag("world", "v6DashPCs") ?? [];

        const npcs =
          actor.getFlag("world", "v6DashNPCs") ?? [];

        if (pcs.includes(data.uuid) || npcs.includes(data.uuid)) {
          ui.notifications.warn(
            `${droppedActor.name} is already registered on another roster.`
          );
          return;
        }

        const current =
          actor.getFlag("world", "v6DashMinors") ?? [];

               const counters =
          actor.getFlag("world", "v6DashMinorCounters") ?? {};

        const number = Math.max(
          counters[data.uuid] ?? 0,
          ...current
            .filter(entry => entry.uuid === data.uuid)
            .map(entry => entry.number ?? 0)
        ) + 1;

        const entry = {
          id: foundry.utils.randomID(),
          uuid: data.uuid,
          number: number
        };

        await actor.setFlag(
          "world",
          "v6DashMinorCounters",
          { ...counters, [data.uuid]: number }
        );

        await actor.setFlag(
          "world",
          "v6DashMinors",
          [...current, entry]
        );

        ui.notifications.info(
          `${droppedActor.name} added to Minor NPCs.`
        );

        console.log(
          "V6 DASH — MINOR NPC STORED:",
          droppedActor.name,
          entry.id
        );
        await v6RenderDashMinors();
      });
    }	

	  
    /* V6 GM DASH — VEHICLE ROSTER DISPLAY */

    const v6RenderDashVehicles = async () => {
      const box =
        app.element?.querySelector('[data-key="DASHVEH"]');

      if (!box) return;

      const savedUuids =
        actor.getFlag("world", "v6DashVehicles") ?? [];

      const doc = box.ownerDocument;

      const originalLabel =
        box.querySelector(".custom-system-label-root");

      let list =
        box.querySelector(".v6-dash-vehicle-list");

        if (!list) {
        list = doc.createElement("div");
        list.classList.add("v6-dash-vehicle-list");
        list.style.width = "100%";
        list.style.padding = "12px";
        list.style.boxSizing = "border-box";
        list.style.alignSelf = "flex-start";
        box.appendChild(list);
      }

      list.replaceChildren();

      for (const uuid of savedUuids) {
        const member = await fromUuid(uuid);

        if (!member) continue;

        const entry = doc.createElement("div");

        entry.classList.add("v6-dash-vehicle-entry");
        entry.dataset.uuid = uuid;

        entry.style.display = "grid";

        entry.style.gridTemplateColumns =
          "minmax(0, 1fr) 44px 60px 24px";

        entry.style.alignItems = "center";
        entry.style.gap = "6px";
        entry.style.width = "100%";
        entry.style.boxSizing = "border-box";

        const memberName = doc.createElement("span");

        memberName.textContent = member.name;
        memberName.style.cursor = "pointer";
        memberName.style.textDecoration = "underline";

        memberName.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          const memberSheet = member.sheet;

          if (
            memberSheet &&
            typeof app.renderChild === "function"
          ) {
            memberSheet._v6RenderAsChild = true;

            try {
              await app.renderChild(
                memberSheet,
                { force: true }
              );

              memberSheet.setPosition({
                width: 762,
                height: 778
              });

              v6KillCsbActorChrome(memberSheet.element);
              v6InstallDetachButton(memberSheet);

            } catch (error) {
              memberSheet._v6RenderAsChild = false;

              console.warn(
                "V6 DASH — CHILD RENDER FAILED:",
                member.name,
                error
              );
            }

            return;
          }

          memberSheet?.render(true);
        };

        const removeButton = doc.createElement("span");

        removeButton.textContent = "×";

        removeButton.title =
          `Remove ${member.name} from Dashboard`;

        removeButton.style.cursor = "pointer";
        removeButton.style.fontWeight = "bold";
        removeButton.style.fontSize = "21px";
        removeButton.style.color = "#d44";

        removeButton.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          const current =
            actor.getFlag("world", "v6DashVehicles") ?? [];

          await actor.setFlag(
            "world",
            "v6DashVehicles",
            current.filter(id => id !== uuid)
          );

          await v6RenderDashVehicles();
        };

        entry.appendChild(memberName);

        /* V6 GM DASH — VEHICLE HEALTH CONTROL */

        const healthDisplay = doc.createElement("span");

        healthDisplay.classList.add("v6-dash-vehicle-health");

        const props = member.system?.props ?? {};

        healthDisplay.textContent =
          `${props.Health ?? 0} / ${props.MAXHEALTH ?? 0}`;

        healthDisplay.title = "Open Health Interface";
        healthDisplay.style.cursor = "pointer";
        healthDisplay.style.fontWeight = "bold";
        healthDisplay.style.whiteSpace = "nowrap";

        healthDisplay.onclick = async (event) => {
          event.preventDefault();
          event.stopPropagation();

          await v6OpenHealthDialog(
            member,
            app.element
          );
        };

        entry.appendChild(healthDisplay);
	  
        entry.appendChild(removeButton);
		        /* V6 GM DASH — VEHICLE INDICATORS */

        memberName.style.gridColumn = "1";
        healthDisplay.style.gridColumn = "3";
        removeButton.style.gridColumn = "4";

        const protectionDisplay = doc.createElement("span");

        protectionDisplay.classList.add(
          "v6-dash-vehicle-protection"
        );

        protectionDisplay.style.gridColumn = "2";
        protectionDisplay.style.fontWeight = "bold";
        protectionDisplay.style.whiteSpace = "nowrap";

        protectionDisplay.innerHTML =
          `<i class="fas fa-shield-alt"></i> ${
            Number(props.PROTECTION ?? 0)
          }`;

        protectionDisplay.title = "Protection";

        entry.appendChild(protectionDisplay);

        for (const child of entry.children) {
          child.style.gridRow = "1";

          child.style.justifySelf =
            child === memberName ? "start" : "center";
        }
        list.appendChild(entry);
      }

      if (originalLabel) {
        originalLabel.style.display =
          list.childElementCount === 0 ? "" : "none";

      } else if (list.childElementCount === 0) {
        list.textContent = "Drop Vehicles Here";
      }
    };

    await v6RenderDashVehicles();
	  
	  /* V6 GM DASH — VEHICLE DROP */

    const vehicleBox =
      app.element?.querySelector('[data-key="DASHVEH"]');

    if (vehicleBox && !vehicleBox._v6DropArmed) {
      vehicleBox._v6DropArmed = true;

      vehicleBox.addEventListener("dragover", event => {
        event.preventDefault();
      });

      vehicleBox.addEventListener("drop", async event => {
        event.preventDefault();
        event.stopPropagation();

        const data =
          foundry.applications.ux.TextEditor.implementation
            .getDragEventData(event);

        if (data.type !== "Actor" || !data.uuid) return;

        const droppedActor = await fromUuid(data.uuid);

        if (!droppedActor) return;

        const template = game.actors.getName("Vehicle");

        if (
          !template ||
          droppedActor.system?.template !== template.id
        ) {
          ui.notifications.warn(
            "Only Vehicles belong here."
          );
          return;
        }

        const current =
          actor.getFlag("world", "v6DashVehicles") ?? [];

        if (current.includes(data.uuid)) {
          ui.notifications.warn(
            `${droppedActor.name} is already registered.`
          );
          return;
        }

        await actor.setFlag(
          "world",
          "v6DashVehicles",
          [...current, data.uuid]
        );

        ui.notifications.info(
          `${droppedActor.name} added to Vehicles.`
        );

        console.log(
          "V6 DASH — VEHICLE STORED:",
          droppedActor.name
        );
	        await v6RenderDashVehicles();	  
      });
    }	  
    return;
  }
	
/*
 * Kill CSB's native Name / Template /
 * template-control chrome on every render.
 */
v6KillCsbActorChrome(app.element);
v6InstallTemplateControls(app);
v6ArmEmbeddedItemLinks(app);
v6ArmSheetPhotoPicker(app);
v6ApplyPhotoZoom(app);
/*
 * V6 CROSS-WINDOW INITIALIZATION
 * Re-arm all actor-sheet enhancements whether
 * this sheet lives in Foundry, inside another
 * detached sheet, or in its own browser window.
 */

v6SetCharacterSheetSize();

v6RefreshCustomSkillTape1();
v6RefreshRemainingCustomSkillTapes();

v6FindHealthDials();
v6FindSkillDrums();

void v6ArmGarages();
void v6ArmStables();

v6ArmBeastAttack1();
v6ArmBeastAttack2();
v6ArmUnarmedCombat();	
if (app._v6RenderAsChild === true) {

  app.setPosition({
    width: 762,
    height: 778
  });

  v6InstallDetachButton(app);

  return;
}
  const characterTemplate =
    game.actors.getName("Character");

  const vehicleTemplate =
    game.actors.getName("Vehicle");

  const beastTemplate =
    game.actors.getName("Beast");

  const validTemplateIds =
    new Set(
      [
        characterTemplate?.id,
        vehicleTemplate?.id,
        beastTemplate?.id
      ].filter(Boolean)
    );

  if (
    !validTemplateIds.has(
      actor.system?.template
    )
  ) return;

  /*
 * Only detach applications currently rendered
 * inside the main Foundry browser document.
 *
 * If already detached, its element belongs to
 * the detached window's document instead.
 */
const currentRoot = app.element;

if (!currentRoot) return;

if (currentRoot.ownerDocument !== document) {
  return;
}

/*
 * ApplicationV2 only.
 */
if (
  typeof app.detachWindow !== "function"
) return;
  try {

    await app.detachWindow();
	  	const detachedRoot = app.element;

if (detachedRoot) {

  const v6RefreshDetachedChrome = () => {

  v6KillCsbActorChrome(
    detachedRoot
  );

};

  const detachedObserver =
    new MutationObserver(() => {

      v6RefreshDetachedChrome();

      v6ArmBeastAttack1();
      v6ArmBeastAttack2();
	  v6ArmUnarmedCombat();
    });

  detachedObserver.observe(
    detachedRoot,
    {
      childList: true,
      subtree: true
    }
  );

  app._v6DetachedObserver =
    detachedObserver;

  v6RefreshDetachedChrome();

  v6ApplyPhotoZoom(app);
	
  v6ArmBeastAttack1();
  v6ArmBeastAttack2();
  v6ArmUnarmedCombat();	
}

    console.log(
      "V6 AUTO POP-OUT:",
      actor.name
    );

  } catch (error) {

    console.warn(
      "V6 AUTO POP-OUT FAILED:",
      actor.name,
      error
    );

  }
});
	
  /* =========================================
     STARTUP COMPLETE
     ========================================= */


});
/* =========================================
   V6 ACTOR DIRECTORY — ADD TO COMBAT
   Tokenless Character / Beast combatants
   ========================================= */

const v6CombatAddsInProgress = new Set();

async function v6AddActorToCombat(actor) {
	
  if (
    !actor ||
    actor.documentName !== "Actor"
  ) return;
	
  if (v6CombatAddsInProgress.has(actor.id)) return;

v6CombatAddsInProgress.add(actor.id);
	
  try {	
	  
  const characterTemplate =
    game.actors.getName("Character");

  const beastTemplate =
    game.actors.getName("Beast");

  const validTemplateIds =
    new Set(
      [
        characterTemplate?.id,
        beastTemplate?.id
      ].filter(Boolean)
    );

  if (
    !validTemplateIds.has(
      actor.system?.template
    )
  ) return;


  let combat =
    game.combat;

  if (!combat) {

    combat =
      await foundry.documents.Combat.create({
        name: "Combat"
      });
  }


 if (
  combat.getCombatantsByActor(actor).length > 0
) {
  return;
}


  await combat.createEmbeddedDocuments(
    "Combatant",
    [
      {
        actorId: actor.id
      }
    ]
  );

  ui.notifications.info(
    `${actor.name} added to combat.`
  );

} finally {

  v6CombatAddsInProgress.delete(actor.id);
}
}

Hooks.on(
  "getActorContextOptions",
  (application, menuItems) => {

    menuItems.push({

      name: "Add to Combat",

      icon:
        '<i class="fa-solid fa-swords"></i>',

      condition: element => {

  const actorId =
    element.dataset?.entryId ??
    element.dataset?.documentId ??
    element.dataset?.actorId;

  const actor =
    game.actors.get(actorId);

  if (!actor) return false;

  const characterTemplate =
    game.actors.getName("Character");

  const beastTemplate =
    game.actors.getName("Beast");

  return (
    actor.system?.template === characterTemplate?.id ||
    actor.system?.template === beastTemplate?.id
  );
},

      callback: async element => {

        const actorId =
          element.dataset?.entryId ??
          element.dataset?.documentId ??
          element.dataset?.actorId;

        const actor =
          game.actors.get(actorId);

        await v6AddActorToCombat(actor);
      }

    });
  }
);

/* =========================================
   V6 COMBAT — MAJOR / MINOR INITIATIVE TIES
   Equal initiative: Major acts before Minor
   ========================================= */

const v6OriginalCombatSort =
  foundry.documents.Combat.prototype._sortCombatants;

foundry.documents.Combat.prototype._sortCombatants =
  function(a, b) {

    const normalSort =
      v6OriginalCombatSort.call(this, a, b);

    /*
     * Only intervene when both combatants have
     * the same actual initiative score.
     */
    if (
      a.initiative === null ||
      a.initiative === undefined ||
      b.initiative === null ||
      b.initiative === undefined ||
      a.initiative !== b.initiative
    ) {
      return normalSort;
    }

    /* V6 COMBAT — DASH TURN ORDER */

    const aOrder =
      a.getFlag("world", "v6DashTurnOrder");

    const bOrder =
      b.getFlag("world", "v6DashTurnOrder");

    const aDash =
      Number.isInteger(aOrder) && aOrder >= 0;

    const bDash =
      Number.isInteger(bOrder) && bOrder >= 0;

    if (aDash && bDash) {
      return aOrder - bOrder;
    }

    if (aDash !== bDash) {
      return aDash ? -1 : 1;
    }
	  
    const aMinor =
      a.actor?.system?.props?.Minor === true;

    const bMinor =
      b.actor?.system?.props?.Minor === true;

    /*
     * Same classification:
     * leave Foundry's normal tie-break alone.
     */
    if (aMinor === bMinor) {

  const aName =
    String(a.actor?.name ?? a.name ?? "");

  const bName =
    String(b.actor?.name ?? b.name ?? "");

  return aName.localeCompare(
    bName,
    undefined,
    {
      sensitivity: "base"
    }
  );
}

    /*
     * Major = Minor unchecked.
     * Major sorts ahead of Minor.
     */
    return aMinor ? 1 : -1;
  };
/* =========================================================
   V6 VEHICLE WEAPONS — LINKED WEAPON DROPDOWN
   ========================================================= */

Hooks.on("renderApplicationV2", (app, element) => {

    const item = app.item ?? app.document;

    if (!item || item.documentName !== "Item") return;

    const root =
  element &&
  typeof element.querySelector === "function"
    ? element
    : app.element;

if (!root) return;

const doc =
  root.ownerDocument;

    const select =
        root.querySelector('[data-key="LNKDWPN"] select');

    // Not one of our Vehicle Weapon sheets
    if (!select) return;

    console.log("V6 LINKED WEAPON SHEET FOUND:", item.name);

    const vehicle = item.parent;

    console.log("V6 LINK OWNER:", vehicle);

    if (!vehicle || vehicle.documentName !== "Actor") {
        select.innerHTML =
            '<option value="">— Mount weapon on vehicle first —</option>';

        return;
    }

    const currentValue =
        item.system?.props?.LNKDWPN ?? "";

    const weapons =
    vehicle.items
        .filter(other => {

            // Don't link weapon to itself
            if (other.id === item.id) return false;

            const props =
                other.system?.props ?? {};

            const partnerId =
                props.LNKDWPN ?? "";

            /*
             * Exclude weapons already paired
             * with some third weapon.
             */
            if (
                partnerId &&
                partnerId !== item.id
            ) {
                return false;
            }

            return (
                Object.hasOwn(props, "LINKD") ||
                Object.hasOwn(props, "LNKDWPN")
            );
        })
            .sort(
                (a, b) =>
                    a.name.localeCompare(b.name)
            );

    console.log(
        "V6 LINKABLE WEAPONS:",
        weapons.map(w => ({
            name: w.name,
            id: w.id
        }))
    );

    select.replaceChildren();

    const none =
        doc.createElement("option");

    none.value = "";
    none.textContent = "— None —";

    select.appendChild(none);

    for (const weapon of weapons) {

        const option =
            doc.createElement("option");

        option.value = weapon.id;
        option.textContent = weapon.name;

        select.appendChild(option);
    }

    if (
        weapons.some(
            weapon => weapon.id === currentValue
        )
    ) {
        select.value = currentValue;
    }

if (!select.dataset.v6LinkedBound) {

    select.dataset.v6LinkedBound = "true";

    select.addEventListener(
        "change",
        async event => {

            const newPartnerId =
                event.currentTarget.value;

            const oldPartnerId =
                item.system?.props?.LNKDWPN ?? "";

            if (newPartnerId === oldPartnerId) return;

            const oldPartner =
                oldPartnerId
                    ? vehicle.items.get(oldPartnerId)
                    : null;

            const newPartner =
                newPartnerId
                    ? vehicle.items.get(newPartnerId)
                    : null;

            /*
             * Don't allow a weapon that is already
             * linked to somebody else.
             */
            if (newPartner) {

                const theirPartnerId =
                    newPartner.system?.props?.LNKDWPN ?? "";

                if (
                    theirPartnerId &&
                    theirPartnerId !== item.id
                ) {
                    const theirPartner =
                        vehicle.items.get(theirPartnerId);

                    ui.notifications.warn(
                        `${newPartner.name} is already linked to `
                        + `${theirPartner?.name ?? "another weapon"}.`
                    );

                    event.currentTarget.value =
                        oldPartnerId;

                    return;
                }
            }

            const updates = [];

            /*
             * Break the old pair from both ends.
             */
            if (
                oldPartner &&
                oldPartner.system?.props?.LNKDWPN === item.id
            ) {
                updates.push(
                    oldPartner.update({
                      "system.props.LNKDWPN": "",
                      "system.props.LINKD": false,
                      "flags.world.v6LinkedPrimary": false
                     })
                );
            }

            /*
             * Update this weapon.
             */
            updates.push(
                item.update({
                   "system.props.LNKDWPN":
                       newPartnerId,

                   "system.props.LINKD":
                       Boolean(newPartnerId),

                   "flags.world.v6LinkedPrimary":
                       Boolean(newPartnerId)
               })
            );

            /*
             * Create reciprocal link.
             */
            if (newPartner) {
                updates.push(
                    newPartner.update({
                      "system.props.LNKDWPN":
                          item.id,

                      "system.props.LINKD":
                          true,

                      "flags.world.v6LinkedPrimary":
                          false
                  })
                );
            }

            await Promise.all(updates);
        }
    );
}
});

/* =========================================================
   V6 VEHICLE WEAPONS — LINKED PAIR DISPLAY
   ========================================================= */

Hooks.on("renderApplicationV2", (app, element) => {

    const actor =
        app.actor ?? app.document;

    if (
        !actor ||
        actor.documentName !== "Actor"
    ) return;

    const vehicleTemplate =
        game.actors.getName("Vehicle");

    if (
        !vehicleTemplate ||
        actor.system?.template !== vehicleTemplate.id
    ) return;

    const root =
  element &&
  typeof element.querySelector === "function"
    ? element
    : app.element;
    if (!root) return;
	const doc =
  root.ownerDocument;
	
    const weaponDrop =
        root.querySelector(
            '[data-key="WEAPONSDROP"]'
        );

    if (!weaponDrop) return;

    const rows =
        Array.from(
            weaponDrop.querySelectorAll(
                "tr.custom-system-dynamicRow"
            )
        );

    if (rows.length === 0) return;


    /*
     * Find which embedded Item belongs to each
     * CSB weapon-list row.
     */
    const rowsByItemId =
        new Map();

    for (const row of rows) {

        row.classList.remove(
            "v6-linked-secondary"
        );

        row.querySelectorAll(
            ".v6-linked-branch"
        ).forEach(branch => branch.remove());

        const link =
            row.querySelector(".content-link");

        if (!link) continue;

        const uuid =
            link.dataset?.uuid ??
            link.getAttribute("data-uuid") ??
            "";

        let itemId = "";

        if (uuid) {
            itemId =
                uuid.split(".").at(-1);
        }

        if (!itemId) {
            itemId =
                link.dataset?.id ??
                row.dataset?.itemId ??
                "";
        }

        if (!itemId) continue;

        rowsByItemId.set(
            itemId,
            row
        );
    }


    /*
     * Put each secondary weapon directly beneath
     * its primary weapon.
     */
    for (const primary of actor.items) {

        const isPrimary =
            primary.getFlag(
                "world",
                "v6LinkedPrimary"
            ) === true;

        if (!isPrimary) continue;

        const secondaryId =
            primary.system?.props?.LNKDWPN ?? "";

        if (!secondaryId) continue;

        const primaryRow =
            rowsByItemId.get(primary.id);

        const secondaryRow =
            rowsByItemId.get(secondaryId);

        if (
            !primaryRow ||
            !secondaryRow
        ) continue;

        /*
         * Move the existing row.
         * We are NOT creating a duplicate.
         */
        primaryRow.insertAdjacentElement(
            "afterend",
            secondaryRow
        );

        secondaryRow.classList.add(
            "v6-linked-secondary"
        );

        const secondaryLink =
            secondaryRow.querySelector(
                ".content-link"
            );

        if (!secondaryLink) continue;

        const branch =
            doc.createElement("span");

        branch.classList.add(
            "v6-linked-branch"
        );

        branch.textContent = "└ ";

        branch.style.marginRight = "2px";

        secondaryLink.insertAdjacentElement(
            "beforebegin",
            branch
        );
    }
});
/* =========================================
   V6 COMBAT — INDEPENDENT MINOR DEFEAT
   ========================================= */

Hooks.once("ready", () => {

  const proto = ui.combat.constructor.prototype;
  const original = proto._onToggleDefeatedStatus;

  proto._onToggleDefeatedStatus =
    async function (combatant) {

      if (
        combatant.getFlag(
          "world", "v6DashEntryType"
        ) === "Minor"
      ) {
        return combatant.update({
          defeated: !combatant.defeated
        });
      }

await original.call(this, combatant);
this.render();
    };

});
/* =========================================
   V6 COMBAT — DEFEAT STATUS REFRESH
   ========================================= */

Hooks.on("createActiveEffect", (effect) => {
  if (
    effect.statuses?.has(
      CONFIG.specialStatusEffects.DEFEATED
    )
  ) {
    ui.combat.render();
  }
});

Hooks.on("deleteActiveEffect", (effect) => {
  if (
    effect.statuses?.has(
      CONFIG.specialStatusEffects.DEFEATED
    )
  ) {
    ui.combat.render();
  }
});
/* =========================================
   V6 COMBAT — CONTINUING DAMAGE
   ========================================= */

Hooks.on("updateCombat", async (combat, changed) => {

  if (
    !game.user.isGM ||
    game.users.activeGM?.id !== game.user.id
  ) return;

  if (!combat.started) return;
  if (!("turn" in changed || "round" in changed)) return;

  const combatant = combat.combatant;
  const actor = combatant?.actor;
  const props = actor?.system?.props;

  if (!props) return;

  if (
    combatant.getFlag("world", "v6DashEntryType") === "Minor"
  ) return;

  const damage = Number(props.PERSISTENTDMG ?? 0);
  const health = Number(props.Health ?? 0);
  const duration = Number(props.PERSISTENTDURATION ?? 0);
  const indefinite = props.PERSISTENTINDEFINITE ?? true;

  if (damage <= 0 || health <= 0) return;
  if (!indefinite && duration <= 0) return;

  if (
    combatant.getFlag("world", "v6PersistentLastRound")
      === combat.round
  ) return;

  await combatant.setFlag(
    "world",
    "v6PersistentLastRound",
    combat.round
  );

  const remaining = Math.max(0, duration - 1);

  const updates = {
    "system.props.Health":
      Math.max(0, health - damage)
  };

  if (!indefinite) {
    updates["system.props.PERSISTENTDURATION"] = remaining;

    if (remaining === 0) {
      updates["system.props.PERSISTENTDMG"] = 0;
      updates["system.props.PERSISTENTTYPE"] = "blank";
      updates["system.props.PERSISTENTINDEFINITE"] = true;
    }
  }

  await actor.update(updates);

const damageName = document.createElement("span");
damageName.textContent = combatant.name;

const damageType = document.createElement("span");
damageType.textContent =
  String(props.PERSISTENTTYPE ?? "Damage").toUpperCase();

await ChatMessage.create({
  speaker: ChatMessage.getSpeaker({ actor }),
  whisper: combatant.hidden
    ? ChatMessage.getWhisperRecipients("GM").map(u => u.id)
    : [],
  content: `
    <div style="text-align:center;">
      <h2>CONTINUING DAMAGE</h2>

      <strong>${damageName.innerHTML}</strong>

      <p style="color:#d44; font-size:1.3em;">
        <strong>
          ${health - Math.max(0, health - damage)}
          ${damageType.innerHTML} DAMAGE
        </strong>
      </p>

      <p>
        HEALTH: ${health} → ${Math.max(0, health - damage)}
      </p>

      <p>
        ${indefinite
          ? "CONTINUES UNTIL CLEARED"
          : remaining > 0
            ? `ROUNDS REMAINING: ${remaining}`
            : "CONTINUING DAMAGE CLEARED"}
      </p>
    </div>
  `
});

});
/* =========================================
   V6 COMBAT — REACTION STATE
   ========================================= */

globalThis.v6GetReactionState = function (combatant) {

  if (!combatant?.actor || !combatant.combat) {
    return null;
  }

  const round = combatant.combat.round;

  const maximum = Math.max(
    0,
    Number(combatant.actor.system?.props?.Notice ?? 0)
  );

  const stored =
    combatant.getFlag("world", "v6Reactions");

  const spent =
    stored?.round === round
      ? Math.max(0, Number(stored.spent ?? 0))
      : 0;

  return {
    round,
    maximum,
    spent,
    remaining: Math.max(0, maximum - spent)
  };
};
/* =========================================
   V6 GM DASH — LIVE REACTION SYNC
   ========================================= */

function v6SyncDashReactions() {

  if (!game.user.isGM) return;

  const root = game.actors.getName("GM DASHBOARD")
    ?.sheet?.element;

  if (!root) return;

  for (const entry of root.querySelectorAll(".v6-dash-pc-entry, .v6-dash-npc-entry")) {

    const display =
      entry.querySelector(".v6-dash-pc-reactions, .v6-dash-npc-reactions");
    if (!display) continue;

    const candidates = game.combat?.started
      ? game.combat.combatants.filter(
          c => c.actor?.uuid === entry.dataset.uuid
        )
      : [];

    const state = candidates.length === 1
      ? v6GetReactionState(candidates[0])
      : null;

    display.textContent = state
      ? `R:${state.remaining}/${state.maximum}`
      : "";
  }
	  /* V6 GM DASH — LIVE MINOR NPC SYNC */

  for (const entry of root.querySelectorAll(".v6-dash-minor-entry")) {

    const combatant = game.combat?.started
      ? Array.from(game.combat.combatants).find(c =>
          c.getFlag("world", "v6DashEntryId") === entry.dataset.id
        )
      : null;

    /* PRONE */

    const proneDisplay =
      entry.querySelector(".v6-dash-minor-prone");

    if (proneDisplay) {
      proneDisplay.style.visibility =
        combatant?.getFlag("world", "v6Prone") === true
          ? "visible"
          : "hidden";
    }

    /* REACTIONS */

    const reactionDisplay =
      entry.querySelector(".v6-dash-minor-reactions");

    const state = combatant
      ? v6GetReactionState(combatant)
      : null;

    if (reactionDisplay) {
      reactionDisplay.textContent = state
        ? `R:${state.remaining}/${state.maximum}`
        : "";
    }

    /* PROTECTION */

    const protectionDisplay =
      entry.querySelector(".v6-dash-minor-protection");

    const member = game.actors.find(
      a => a.uuid === entry.dataset.uuid
    );

    if (protectionDisplay && member) {
      protectionDisplay.innerHTML =
        `<i class="fas fa-shield-alt"></i> ${
          Number(member.system?.props?.PROTECTION ?? 0)
        }`;
    }
  }
}

for (const hook of [
  "updateCombatant",
  "createCombatant",
  "deleteCombatant",
  "updateCombat",
  "deleteCombat",
  "updateActor"
]) {
  Hooks.on(hook, v6SyncDashReactions);
}
/* =========================================
   V6 COMBAT — SPEND REACTION
   ========================================= */

globalThis.v6SpendReaction = async function (combatant) {

  const state = v6GetReactionState(combatant);

  if (!state) return false;

  if (state.remaining <= 0) {
    ui.notifications.warn(
      `${combatant.name} — REACTIONS EXHAUSTED`
    );
    return false;
  }

  await combatant.setFlag(
    "world",
    "v6Reactions",
    {
      round: state.round,
      spent: state.spent + 1
    }
  );

  return true;
};
/* =========================================
   V6 COMBAT — GRAPPLE INDICATORS
   ========================================= */

Hooks.on("renderCombatTracker", (app, html) => {

  const root = html instanceof HTMLElement
    ? html
    : html?.[0];

  if (!root) return;

  const combat = app.viewed ?? game.combat;

  if (!combat) return;

  const rows = root.querySelectorAll(
    "li.combatant[data-combatant-id]"
  );

  for (const row of rows) {

    row.querySelectorAll(".v6-grapple-label")
      .forEach(label => label.remove());

    const combatant = combat.combatants.get(
      row.dataset.combatantId
    );

    const grapple = combatant?.getFlag(
      "world", "v6Grapple"
    );

    if (!grapple) continue;

    const partner = combat.combatants.get(
      grapple.partnerId
    );

    if (!partner) continue;

    if (!game.user.isGM &&
        (combatant.hidden || partner.hidden)) {
      continue;
    }

    const label = document.createElement("div");

    label.className = "v6-grapple-label";

    label.style.cssText = `
      color: #d99b35;
      font-size: 10px;
      font-weight: bold;
      line-height: 14px;
      pointer-events: none;
    `;

    const icon = document.createElement("i");

    icon.className = "fa-solid fa-link";
    icon.style.marginRight = "4px";

    label.append(icon);

    label.append(
      grapple.role === "grappler"
        ? `Grappling ${partner.name}`
        : `Grappled by ${partner.name}`
    );

    row.querySelector(".token-name")
      ?.append(label);
  }
});
/* =========================================
   V6 COMBAT — MINOR PRONE INDICATORS
   ========================================= */

Hooks.on("renderCombatTracker", (app, html) => {

  const root = html instanceof HTMLElement
    ? html
    : html?.[0];

  if (!root) return;

  const combat = app.viewed ?? game.combat;

  if (!combat) return;

  const rows = root.querySelectorAll(
    "li.combatant[data-combatant-id]"
  );

  for (const row of rows) {

    row.querySelectorAll(".v6-minor-prone")
      .forEach(label => label.remove());

    const combatant = combat.combatants.get(
      row.dataset.combatantId
    );

    if (!combatant) continue;

    if (
      combatant.getFlag(
        "world", "v6DashEntryType"
      ) !== "Minor"
    ) continue;

    if (!game.user.isGM && combatant.hidden)
      continue;

    const prone =
      combatant.getFlag("world", "v6Prone") === true;

    if (!game.user.isGM && !prone)
      continue;

    const label = document.createElement(
      game.user.isGM ? "button" : "div"
    );

    label.className = "v6-minor-prone";

    label.textContent = prone
      ? "▼ PRONE"
      : "○ PRONE";

    label.style.cssText = `
      display: block;
      width: fit-content;
      color: ${prone ? "#d99b35" : "#888"};
      font-size: 10px;
      font-weight: bold;
      line-height: 14px;
      background: transparent;
      border: none;
      padding: 0 4px;
      margin: 0;
      cursor: ${game.user.isGM ? "pointer" : "default"};
    `;

    if (game.user.isGM) {

      label.type = "button";

      label.title = prone
        ? "Clear PRONE"
        : "Set PRONE";

      label.addEventListener("click", async event => {

        event.preventDefault();
        event.stopPropagation();

        if (!game.user.isGM) return;

        label.disabled = true;

        try {
await combatant.unsetFlag(
  "world", "v6MinorBalanceSource"
);
          await combatant.setFlag(
            "world",
            "v6Prone",
            combatant.getFlag(
              "world", "v6Prone"
            ) !== true
          );

          app.render();

        } catch (error) {

          console.error(
            "V6 MINOR PRONE TOGGLE ERROR:",
            error
          );

        } finally {

          label.disabled = false;
        }
      });
    }

    row.querySelector(".token-name")
      ?.append(label);
  }
});
/* =========================================
   V6 COMBAT — SIMULTANEOUS GROUP INDICATORS
   ========================================= */

Hooks.on("renderCombatTracker", (app, html) => {

  const root = html instanceof HTMLElement
    ? html
    : html?.[0];

  if (!root) return;

  const combat = app.viewed ?? game.combat;

  if (!combat) return;

  const rows = root.querySelectorAll(
    "li.combatant[data-combatant-id]"
  );

  /* V6 COMBAT — SIMULTANEOUS VISIBILITY */

  const visibleGroupCounts = new Map();

  for (const row of rows) {

    const combatant = combat.combatants.get(
      row.dataset.combatantId
    );

    if (!combatant) continue;

    if (!game.user.isGM && combatant.hidden) continue;

    const group = combatant.getFlag(
      "world",
      "v6DashSimultaneousGroup"
    );

    if (!group) continue;

    visibleGroupCounts.set(
      group,
      (visibleGroupCounts.get(group) ?? 0) + 1
    );
  }
	
  let previousGroup = null;

  for (const row of rows) {

    const combatant = combat.combatants.get(
      row.dataset.combatantId
    );

        const rawGroup = combatant?.getFlag(
      "world",
      "v6DashSimultaneousGroup"
    );

    const group = (
      rawGroup &&
      (game.user.isGM || !combatant?.hidden) &&
      (visibleGroupCounts.get(rawGroup) ?? 0) >= 2
    ) ? rawGroup : null;

    if (row.dataset.v6SimultaneousDecorated) {

      row.style.removeProperty("border-left");
      row.style.removeProperty("margin-top");

      delete row.dataset.v6SimultaneousDecorated;
    }

    row.querySelectorAll(
      ".v6-simultaneous-label"
    ).forEach(label => label.remove());

    if (group) {

      row.dataset.v6SimultaneousDecorated = "true";

      row.style.borderLeft =
        "4px solid #d99b35";

      if (previousGroup &&
          group !== previousGroup) {

        row.style.marginTop = "5px";
      }

      if (group !== previousGroup) {

        const label = document.createElement("div");

        label.className =
          "v6-simultaneous-label";

        label.textContent =
          "⚡ SIMULTANEOUS";

        label.style.cssText = `
          color: #d99b35;
          font-size: 10px;
          font-weight: bold;
          letter-spacing: 0.5px;
          line-height: 14px;
          pointer-events: none;
        `;

        row.querySelector(".token-name")
          ?.prepend(label);
      }
    }

    previousGroup = group ?? null;
  }
});
/* =========================================
   V6 GRAPPLE — RELEASE HANDLER
   ========================================= */

Hooks.on("createChatMessage", async message => {

  if (
    !game.user.isGM ||
    game.users.activeGM?.id !== game.user.id
  ) return;

  const request = message.getFlag(
    "world", "v6ReleaseRequest"
  );

  if (!request) return;

  try {

    const combat = game.combat;

    if (combat?.id !== request.combatId) return;

    const holder = combat.combatants.get(
      request.holderId
    );

    if (!holder?.actor || !message.author) return;

    if (
      !message.author.isGM &&
      !holder.actor.testUserPermission(
        message.author, "OWNER"
      )
    ) return;

    const relationship = holder.getFlag(
      "world", "v6Grapple"
    );

    const opponent = combat.combatants.get(
      relationship?.partnerId
    );

    const reciprocal = opponent?.getFlag(
      "world", "v6Grapple"
    );

    if (
      relationship?.role !== "grappler" ||
      reciprocal?.role !== "grappled" ||
      reciprocal.partnerId !== holder.id ||
      !request.relationshipId ||
      relationship.resistanceMessageId !==
        request.relationshipId ||
      reciprocal.resistanceMessageId !==
        request.relationshipId
    ) return;
/* V6 SLAM — DAMAGE AND PRONE */

const isSlam = request.maneuver === "slam";

const slamDamage = Number(
  holder.actor?.system.props?.Muscle
);

if (isSlam) {

  if (!Number.isFinite(slamDamage) || slamDamage <= 0) {
    ui.notifications.warn(
      "SLAM — Invalid Muscle value."
    );
    return;
  }

  if (
    opponent.getFlag("world", "v6DashEntryType") === "Minor"
  ) {

    await opponent.unsetFlag(
      "world", "v6MinorBalanceSource"
    );

    await opponent.setFlag(
      "world", "v6Prone", true
    );

  } else {

    await opponent.actor.update({
      "system.props.PRONE": true
    });

  }

}
    const resistanceMessage = game.messages.get(
      request.relationshipId
    );

    if (resistanceMessage) {

      await resistanceMessage.update({
        flags: {
          world: {
            v6GrappleEnded: true,
            v6GrappleCorrection:
              new foundry.data.operators.ForcedDeletion()
          }
        }
      });

    }

    await combat.updateEmbeddedDocuments(
      "Combatant",
      [holder, opponent].map(c => ({
        _id: c.id,
        flags: {
          world: {
            v6Grapple:
              new foundry.data.operators.ForcedDeletion()
          }
        }
      }))
    );

    const description = document.createElement("div");

description.textContent =
  holder.hidden || opponent.hidden
    ? (isSlam ? "Slam successful." : "Grapple released.")
    : (isSlam
        ? `${holder.name} slams ${opponent.name}.`
        : `${holder.name} releases ${opponent.name}.`);

    await ChatMessage.create({
      speaker: holder.hidden
        ? { alias: "Combat" }
        : ChatMessage.getSpeaker({
            actor: holder.actor
          }),
      content: `
        <div style="text-align:center;">
          <h3 style="color:#d99b35;">
            <i class="fa-solid fa-link-slash"></i>
${isSlam ? "SLAM" : "RELEASE"}
          </h3>
          ${description.innerHTML}
          <hr>
${isSlam
  ? `<strong>Damage: ${slamDamage} N</strong>
     <hr>
     Opponent is Prone.
     <hr>
     Action — No roll required.`
  : "No roll required."}
        </div>
      `
    });

    await message.delete();

    console.log("V6 VOLUNTARY RELEASE — SORK");

  } catch (error) {

    console.error("V6 RELEASE ERROR", error);

  }

});
