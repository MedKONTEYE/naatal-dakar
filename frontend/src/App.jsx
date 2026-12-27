import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Carte from './pages/Carte';
import Interventions from './pages/Interventions';
import Reverdissement from './pages/Reverdissement';
import GreenRewards from './pages/GreenRewards';
import Salubrite from './pages/Salubrite';
import Mobilisation from './pages/Mobilisation';
import Equipes from './pages/Equipes';
import Rapports from './pages/Rapports';
import Parametres from './pages/Parametres';
import Utilisateurs from './pages/Utilisateurs';
import Login from './pages/Login';
import Accueil from './pages/Accueil';
import MonCompte from './pages/MonCompte';
import Messages from './pages/Messages';
import Plantes from './pages/Plantes';
import NouvellePlante from './pages/NouvellePlante';
import PlanteDetail from './pages/PlanteDetail';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CampaignProvider } from './context/CampaignContext';
import { DataSyncProvider } from './context/DataSyncContext';
import { ProgrammeProvider } from './context/ProgrammeContext';
import { MessagingProvider } from './context/MessagingContext';
import InactivityGuard from './components/InactivityGuard';

// La page de scan embarque la bibliothèque de lecture de QR codes :
// on la charge à la demande pour ne pas alourdir le bundle initial.
const ScanArbre = lazy(() => import('./pages/ScanArbre'));
const PayerAvecPoints = lazy(() => import('./pages/PayerAvecPoints'));

const PageLoader = () => (
  <div className="flex h-64 items-center justify-center">
    <div className="h-12 w-12 animate-spin rounded-full border-4 border-naatal-green/20 border-t-naatal-green" />
  </div>
);

// Les pages d'administration (utilisateurs, permissions) sont inaccessibles
// aux comptes qui ne disposent pas de la permission requise.
const AdminRoute = ({ children, permission = 'users.read' }) => {
  const { user, can } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!can(permission)) return <Navigate to="/" replace />;
  return children;
};

// La « Vue d'ensemble » (tableau de bord global) est réservée aux
// administrateurs : les autres rôles sont renvoyés vers les interventions.
const AdminOnlyRoute = ({ children }) => {
  const { user, isAdmin } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/interventions" replace />;
  return children;
};

// Page d'accueil publique : un visiteur découvre le programme et les
// fonctionnalités ; un utilisateur déjà connecté rejoint directement son
// espace de travail (tableau de bord pour un administrateur, interventions
// pour les autres rôles).
const HomeRoute = () => {
  const { user, isAdmin } = useAuth();
  if (!user) return <Accueil />;
  return <Navigate to={isAdmin ? '/tableau-de-bord' : '/interventions'} replace />;
};

// Toutes les pages de l'application exigent une session active : un visiteur
// non connecté est renvoyé vers /login, puis revient à la page demandée.
const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
};

function AppRoutes() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-naatal-cream">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-naatal-green"></div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<HomeRoute />} />
      <Route path="/login" element={<Login />} />
      {/* Fiche publique accessible directement en scannant le QR code d'une plante. */}
      <Route path="/p/:id" element={<PlanteDetail publicMode />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <MessagingProvider>
              <Layout>
                <Routes>
                  <Route
                    path="/tableau-de-bord"
                    element={
                      <AdminOnlyRoute>
                        <Dashboard />
                      </AdminOnlyRoute>
                    }
                  />
                  <Route path="/carte" element={<Carte />} />
                  <Route path="/interventions" element={<Interventions />} />
                  <Route path="/reverdissement" element={<Reverdissement />} />
                  <Route path="/green-rewards" element={<GreenRewards />} />
                  <Route path="/plantes" element={<Plantes />} />
                  <Route path="/plantes/nouvelle" element={<NouvellePlante />} />
                  <Route path="/plantes/:id" element={<PlanteDetail />} />
                  <Route
                    path="/payer-points"
                    element={
                      <Suspense fallback={<PageLoader />}>
                        <PayerAvecPoints />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/scan-arbre"
                    element={
                      <Suspense fallback={<PageLoader />}>
                        <ScanArbre />
                      </Suspense>
                    }
                  />
                  <Route path="/salubrite" element={<Salubrite />} />
                  <Route path="/mobilisation" element={<Mobilisation />} />
                  <Route path="/equipes" element={<Equipes />} />
                  <Route path="/messages" element={<Messages />} />
                  <Route path="/rapports" element={<Rapports />} />
                  <Route
                    path="/utilisateurs"
                    element={
                      <AdminRoute>
                        <Utilisateurs />
                      </AdminRoute>
                    }
                  />
                  <Route path="/parametres" element={<Parametres />} />
                  <Route path="/compte" element={<MonCompte />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Layout>
            </MessagingProvider>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <DataSyncProvider>
      <AuthProvider>
        <ProgrammeProvider>
          <CampaignProvider>
            <Router>
              <InactivityGuard />
              <AppRoutes />
            </Router>
          </CampaignProvider>
        </ProgrammeProvider>
      </AuthProvider>
    </DataSyncProvider>
  );
}

export default App;
