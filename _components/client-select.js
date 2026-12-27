"use client";

import { useEffect, useRef, useState } from "react";
import { addClient } from "../_actions/add-client";

export const ClientSelect = ({
  clients,
  value,
  onChange,
  disabled,
  isLoading,
  onClientAdded,
  cssClasses = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [addError, setAddError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchQuery("");
        setIsAddingNew(false);
        setNewClientName("");
        setAddError(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isAddingNew && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isAddingNew]);

  const isDisabled = disabled || isLoading;

  const filteredClients = clients.filter((client) =>
    client.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const closeMenu = () => {
    setIsOpen(false);
    setSearchQuery("");
    setIsAddingNew(false);
    setNewClientName("");
    setAddError(null);
  };

  const handleToggle = () => {
    if (isDisabled) return;
    if (isOpen) {
      closeMenu();
    } else {
      setIsOpen(true);
      setSearchQuery("");
      searchInputRef.current?.focus();
    }
  };

  const handleSearchFocus = () => {
    if (isDisabled) return;
    if (!isOpen) {
      setIsOpen(true);
      setSearchQuery("");
    }
  };

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
    if (!isOpen) {
      setIsOpen(true);
    }
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu();
      searchInputRef.current?.blur();
    } else if (
      event.key === "Enter" &&
      isOpen &&
      searchQuery.trim() &&
      filteredClients.length > 0
    ) {
      event.preventDefault();
      handleSelect(filteredClients[0]);
      searchInputRef.current?.blur();
    }
  };

  const handleSelect = (client) => {
    onChange(client);
    closeMenu();
  };

  const handleOpenAddNew = () => {
    setIsAddingNew(true);
    setAddError(null);
    setNewClientName("");
  };

  const handleCancelAdd = () => {
    setIsAddingNew(false);
    setNewClientName("");
    setAddError(null);
  };

  const handleAddSubmit = async () => {
    const trimmedName = newClientName.trim();
    if (!trimmedName) {
      setAddError("Please enter a client name.");
      return;
    }

    const exists = clients.some(
      (client) => client.toLowerCase() === trimmedName.toLowerCase()
    );
    if (exists) {
      setAddError("Client already exists.");
      return;
    }

    setIsSubmitting(true);
    setAddError(null);

    const result = await addClient(trimmedName);

    setIsSubmitting(false);

    if (result.success) {
      onClientAdded(result.client);
      closeMenu();
    } else {
      setAddError(result.error || "Failed to add client.");
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddSubmit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      handleCancelAdd();
    }
  };

  const placeholder = isLoading
    ? "Loading clients..."
    : value || "Client Name";

  return (
    <div ref={containerRef} className={`relative flex-1 min-w-0 ${cssClasses}`}>
      <div
        className={`w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 flex items-center ${
          isDisabled ? "opacity-50" : ""
        }`}
      >
        <input
          ref={searchInputRef}
          type="text"
          value={isOpen ? searchQuery : value}
          onFocus={handleSearchFocus}
          onChange={handleSearchChange}
          onKeyDown={handleSearchKeyDown}
          disabled={isDisabled}
          placeholder={placeholder}
          aria-label="Client Name"
          aria-expanded={isOpen}
          className="flex-1 min-w-0 p-2 bg-transparent text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none truncate"
        />
        <button
          type="button"
          onClick={handleToggle}
          disabled={isDisabled}
          aria-label="Toggle client list"
          className="px-2 py-2 text-xs text-gray-500 dark:text-gray-400 cursor-pointer disabled:cursor-default"
        >
          {isOpen ? "▲" : "▼"}
        </button>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1 z-20 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 shadow-lg rounded">
          {isAddingNew ? (
            <div className="p-2 space-y-2">
              <input
                ref={inputRef}
                type="text"
                value={newClientName}
                onChange={(e) => {
                  setNewClientName(e.target.value);
                  if (addError) setAddError(null);
                }}
                onKeyDown={handleKeyDown}
                placeholder="New client name"
                disabled={isSubmitting}
                className="w-full border border-gray-300 dark:border-gray-600 p-1.5 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 rounded text-sm"
              />
              {addError && (
                <p className="text-xs text-red-500 dark:text-red-400">
                  {addError}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleAddSubmit}
                  disabled={isSubmitting}
                  className="bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white px-2 py-1 rounded text-sm transition-colors"
                >
                  {isSubmitting ? "Adding..." : "Add"}
                </button>
                <button
                  type="button"
                  onClick={handleCancelAdd}
                  disabled={isSubmitting}
                  className="bg-gray-500 hover:bg-gray-600 disabled:opacity-50 text-white px-2 py-1 rounded text-sm transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto">
              {!searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => handleSelect("")}
                  className="w-full text-left px-3 py-2 text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Client Name
                </button>
              )}
              {filteredClients.length > 0 ? (
                filteredClients.map((client) => (
                  <button
                    key={client}
                    type="button"
                    onClick={() => handleSelect(client)}
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 ${
                      value === client
                        ? "bg-blue-50 dark:bg-gray-700 font-medium text-blue-600 dark:text-blue-300"
                        : "text-gray-900 dark:text-gray-100"
                    }`}
                  >
                    {client}
                  </button>
                ))
              ) : (
                <p className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
                  No matching clients
                </p>
              )}
              <div className="border-t border-gray-200 dark:border-gray-600">
                <button
                  type="button"
                  onClick={handleOpenAddNew}
                  className="w-full text-left px-3 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  + Add new client
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
