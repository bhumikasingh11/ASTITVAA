import React, { useState } from "react";
import { rightsCategories, legalResources } from "../data/rightsData";
import RightsCategoryCard from "../components/rights/RightsCategoryCard";
import SituationSelector from "../components/rights/SituationSelector";
import RightsResults from "../components/rights/RightsResults";

export default function KnowYourRights() {
  const [step, setStep] = useState(1);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [selectedSituations, setSelectedSituations] = useState([]);
  const [userDescription, setUserDescription] = useState("");

  const selectedCategory = rightsCategories.find(
    (c) => c.id === selectedCategoryId
  );

  const handleSelectCategory = (categoryId) => {
    setSelectedCategoryId(categoryId);
    setSelectedSituations([]);
    setStep(2);
  };

  const handleToggleSituation = (situationId) => {
    setSelectedSituations((prev) =>
      prev.includes(situationId)
        ? prev.filter((id) => id !== situationId)
        : [...prev, situationId]
    );
  };

  const handleReset = () => {
    setStep(1);
    setSelectedCategoryId(null);
    setSelectedSituations([]);
    setUserDescription("");
  };

  const handleEditSelection = () => {
    setStep(2);
  };

  // Purely local filtering without any AI or external API calls
  const matchedResources = legalResources.filter((res) => {
    if (res.category !== selectedCategoryId && res.category !== "general") {
      return false;
    }
    return res.situations.some((sitId) => selectedSituations.includes(sitId));
  });

  return (
    <div className="min-h-screen py-12 px-5 md:px-8 glow-bg">
      <div className="max-w-5xl mx-auto space-y-10">

        {/* STEP 1: DOMAIN SELECTION */}
        {step === 1 && (
          <div className="space-y-10 animate-fadeIn">
            {/* Header */}
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="chip text-xs font-bold text-coral border-coral/30">
                100% PUBLIC LEGAL INFORMATION
              </span>
              <h1 className="text-3xl md:text-5xl font-extrabold text-offwhite tracking-tight">
                KNOW YOUR RIGHTS
              </h1>
              <p className="text-base md:text-lg text-white/70 leading-relaxed">
                Understand your rights. Find trusted official information. Know where to learn more.
              </p>
            </div>

            {/* 5 Domain Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rightsCategories.map((category) => (
                <RightsCategoryCard
                  key={category.id}
                  category={category}
                  isSelected={selectedCategoryId === category.id}
                  onSelect={handleSelectCategory}
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 2: SITUATION SELECTION & DESCRIPTION */}
        {step === 2 && selectedCategory && (
          <SituationSelector
            category={selectedCategory}
            selectedSituations={selectedSituations}
            onToggleSituation={handleToggleSituation}
            userDescription={userDescription}
            onDescriptionChange={setUserDescription}
            onBack={() => setStep(1)}
            onSubmit={() => setStep(3)}
          />
        )}

        {/* STEP 3: RESULTS & LEGAL INFORMATION */}
        {step === 3 && selectedCategory && (
          <RightsResults
            category={selectedCategory}
            selectedSituations={selectedSituations}
            userDescription={userDescription}
            matchedResources={matchedResources}
            onEditSelection={handleEditSelection}
            onReset={handleReset}
          />
        )}
      </div>
    </div>
  );
}
