import React from "react";
import Modal from "./modal/Modal";

type Props = {
  onClose: () => void;
};

const StoreError: React.FC<Props> = ({ onClose }) => (
  <Modal onClose={onClose}>
    <h2>Settings can't be saved</h2>
    <p>
      The browser won't let this page load or save its settings. Private
      browsing does this most often; low disk space or a damaged browser
      profile can too.
    </p>
    <p>
      If you had settings before, try restarting the browser — it's often
      temporary.
    </p>
  </Modal>
);

export default StoreError;
