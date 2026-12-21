import { useNavigate } from "react-router";
import { getClaims } from "./auth";

export function Home(){
    const navigate = useNavigate();
    let path = "";
        switch(getClaims()?.role){
            case "HQ":
                path="/hq/disposalstatistics";
                break;
            case "STORE":
                path="/store/sales";
                break;
            case "HQ_ADMIN":
                path="/hqadmin";
                break;
        }
        navigate(path, { replace: true });
}
