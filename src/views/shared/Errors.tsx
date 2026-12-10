import React from "react";
import { ErrorContext } from "../../contexts/error";
import Modal from "./modal/Modal";

type Props = {
  onClose: () => void;
};

const Errors: React.FC<Props> = ({ onClose }) => {
  const { errors } = React.useContext(ErrorContext);
  return (
    <Modal onClose={onClose}>
      <h2>Something went wrong</h2>
      {errors.map((error, index) => (
        <div key={index} className="Modal-item">
          {error.message}
        </div>
      ))}
    </Modal>
  );
};

export default Errors;
