import { BrowserRouter } from "react-router";
import { PreferenceProvider } from "@/components/shared/PreferenceProvider";
import { AppDataProvider } from "@/components/shared/AppDataProvider";
import { AppTitleBar } from "@/components/shared/AppTitleBar";
import { WorkspaceNavigationProvider } from "@/components/shared/WorkspaceNavigationProvider";
import { AppRoutes } from "@/routes/AppRoutes";

export function App() {
  return (
    <BrowserRouter>
      <PreferenceProvider>
        <WorkspaceNavigationProvider>
          <AppTitleBar />
          <div className="application-content">
            <AppDataProvider>
              <AppRoutes />
            </AppDataProvider>
          </div>
        </WorkspaceNavigationProvider>
      </PreferenceProvider>
    </BrowserRouter>
  );
}
