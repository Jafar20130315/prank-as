// 🔴 ТУМБЛЕР ТЕХРАБОТ: true — закрыть сайт, false — сайт работает
    const isMaintenanceMode = false;

    document.addEventListener("DOMContentLoaded", () => {
      const overlay = document.getElementById("maintenanceOverlay");
      if (!overlay) return;
      if (isMaintenanceMode) {
        overlay.classList.add("active");
        document.body.style.overflow = "hidden";
        document.body.style.pointerEvents = "none";
        overlay.style.pointerEvents = "auto";
      } else {
        document.body.style.overflow = "";
        document.body.style.pointerEvents = "";
        overlay.remove();
      }
    });