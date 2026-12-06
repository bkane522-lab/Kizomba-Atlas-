(() => {
  "use strict";

  let supabaseClient = null;

  document.addEventListener("DOMContentLoaded", init);

  async function init() {
    const message = document.getElementById("resetMessage");
    const button = document.getElementById("submitButton");
    const form = document.getElementById("resetPasswordForm");

    if (
      !window.supabase ||
      !window.KIZOMBA_ATLAS_CONFIG ||
      !window.KIZOMBA_ATLAS_CONFIG.SUPABASE_URL ||
      !window.KIZOMBA_ATLAS_CONFIG.SUPABASE_ANON_KEY
    ) {
      setMessage(
        "Configuration Supabase indisponible.",
        "error"
      );

      button.disabled = true;

      return;
    }

    supabaseClient = window.supabase.createClient(
      window.KIZOMBA_ATLAS_CONFIG.SUPABASE_URL,
      window.KIZOMBA_ATLAS_CONFIG.SUPABASE_ANON_KEY
    );

    /*
      Supabase peut arriver sur cette page avec :
      - une session de récupération déjà créée
      - un code dans l'URL
      - des tokens dans le hash

      Le client Supabase JS gère automatiquement
      la majorité de ces cas.
    */

    try {
      const {
        data,
        error
      } = await supabaseClient.auth.getSession();

      if (error) {
        console.error(error);
      }

      if (data && data.session) {
        setMessage(
          "Lien validé. Tu peux choisir ton nouveau mot de passe.",
          "success"
        );
      } else {
        /*
          On laisse quand même le formulaire actif :
          onAuthStateChange peut recevoir PASSWORD_RECOVERY
          juste après le chargement.
        */

        setMessage(
          "Validation du lien de récupération…"
        );
      }

    } catch (error) {
      console.error(error);

      setMessage(
        "Impossible de vérifier le lien de récupération.",
        "error"
      );
    }

    supabaseClient.auth.onAuthStateChange(
      (event, session) => {
        if (
          event === "PASSWORD_RECOVERY" ||
          event === "SIGNED_IN"
        ) {
          if (session) {
            setMessage(
              "Lien validé. Tu peux choisir ton nouveau mot de passe.",
              "success"
            );
          }
        }
      }
    );

    form.addEventListener(
      "submit",
      handleSubmit
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const password =
      document.getElementById("newPassword").value;

    const confirmation =
      document.getElementById("confirmPassword").value;

    const button =
      document.getElementById("submitButton");

    if (password.length < 8) {
      setMessage(
        "Le mot de passe doit contenir au moins 8 caractères.",
        "error"
      );

      return;
    }

    if (password !== confirmation) {
      setMessage(
        "Les deux mots de passe ne correspondent pas.",
        "error"
      );

      return;
    }

    if (!supabaseClient) {
      setMessage(
        "Connexion Supabase indisponible.",
        "error"
      );

      return;
    }

    button.disabled = true;
    button.textContent = "Enregistrement…";

    try {
      const {
        data: sessionData,
        error: sessionError
      } =
        await supabaseClient.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (
        !sessionData ||
        !sessionData.session
      ) {
        setMessage(
          "Le lien de récupération n'est plus valide. Demande un nouveau lien de réinitialisation.",
          "error"
        );

        button.disabled = false;
        button.textContent =
          "Enregistrer le nouveau mot de passe";

        return;
      }

      const {
        error
      } =
        await supabaseClient.auth.updateUser({
          password
        });

      if (error) {
        throw error;
      }

      setMessage(
        "Mot de passe modifié avec succès. Redirection vers l'administration…",
        "success"
      );

      /*
        On déconnecte la session de récupération
        pour obliger une nouvelle connexion propre.
      */
      await supabaseClient.auth.signOut();

      window.setTimeout(
        () => {
          window.location.href =
            "./admin.html";
        },
        1400
      );

    } catch (error) {
      console.error(error);

      setMessage(
        error.message ||
          "Impossible de modifier le mot de passe.",
        "error"
      );

      button.disabled = false;
      button.textContent =
        "Enregistrer le nouveau mot de passe";
    }
  }

  function setMessage(
    text,
    type = ""
  ) {
    const element =
      document.getElementById(
        "resetMessage"
      );

    if (!element) {
      return;
    }

    element.textContent =
      text || "";

    element.classList.remove(
      "success",
      "error"
    );

    if (type) {
      element.classList.add(
        type
      );
    }
  }
})();
